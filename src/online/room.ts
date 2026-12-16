import { type StoreApi, createStore } from "zustand/vanilla";
import { forgetHostedRoom } from "../app/roomId";
import {
	IllegalMoveError,
	type Move,
	type PlayerView,
	type RulesConfig,
	type Seat,
	type SeenEvent,
} from "../engine";
import type { Sound } from "../shared/sound";
import { humanTiming } from "../versus/computerGame";
import {
	type TableControl,
	type TableDriver,
	type TableGame,
	createTableGame,
} from "../versus/tableGame";
import { browserClock } from "./browserClock";
import { takeRoomOver } from "./hostPage";
import type { RoomNetwork } from "./network";
import { roomTimeouts } from "./peer/config";
import { keepGuestToken, keepHostedGame } from "./roomKeep";
import {
	type GuestSession,
	type GuestStatus,
	createGuestSession,
} from "./session/guestSession";
import {
	type HostSession,
	type HostStatus,
	createHostSession,
} from "./session/hostSession";
import {
	type Intent,
	type RematchAction,
	guestSeat,
	hostSeat,
} from "./session/protocol";
import type { RematchStatus } from "./session/rematch";
import type { EndReason, Unreached } from "./session/status";

// One Room as a browser tab's page drives it: it reaches the network, runs
// the Host's or the Guest's session over it, and once the game is on, shows
// it on a table store like a game against the Computer.

/** Who this tab is in the Room: whoever opened it, or whoever joined it. */
type RoomRole = "host" | "guest";

/** Where the Room stands: what its session says, on either side. */
type RoomPhase = HostStatus | GuestStatus;

type RoomState = {
	role: RoomRole;
	phase: RoomPhase;
	/** In `connecting`: the signalling server is slow to answer. */
	stillTrying: boolean;
	/** In `couldNotConnect`: who was out of reach. */
	unreached: Unreached | null;
	/** In `ended`: why. */
	endReason: EndReason | null;
	/** The game as the table shows it, from the moment it starts. */
	table: StoreApi<TableGame> | null;
	/** Counts the Room's games from 1: a rematch puts up a new table. */
	game: number;
	/** Where a rematch stands, on the ledger. */
	rematch: RematchStatus;
};

type Room = {
	store: StoreApi<RoomState>;
	/** What this side does about a rematch on the ledger. */
	rematch: (action: RematchAction) => void;
	/** The Host waits on for an opponent that disconnected. */
	keepWaiting: () => void;
	/** The page is in view again: checks that the connection still lives. */
	wake: () => void;
	/**
	 * Leaves the Room for good: tells the opponent, then closes the network. A
	 * game still on ends. A page that just goes away, as in a refresh, must
	 * not call this: it may come back.
	 */
	close: () => void;
};

type RoomOptions = {
	roomId: string;
	role: RoomRole;
	network: RoomNetwork;
	/** The Host's game seed; a cryptographic random one unless replaced. */
	createSeed?: () => number;
	rules?: RulesConfig;
	/** The protocol version to speak; only tests change it. */
	version?: number;
	/**
	 * How long a Card the opponent takes from the Agora glows before it
	 * moves, in milliseconds, as the Computer's does.
	 */
	take?: number;
	/** Plays a sound effect; the shared sound effects unless replaced. */
	playSound?: (sound: Sound) => void;
};

/** A move without its Seat, as a session takes it. */
const intentOf = ({ seat: _seat, ...intent }: Move): Intent => intent as Intent;

type Change = { view: PlayerView; events: SeenEvent[] };

/**
 * Shows each change on the table in turn. A Card the opponent takes from the
 * Agora glows for `take` first, as the Computer's does, and the changes
 * after it wait their turn. `resume` picks up a glow whose timer the table
 * stopped (it stops them all when it is put away).
 */
const pacer = (table: TableControl, you: Seat, take: number) => {
	const queue: Change[] = [];
	/** The change whose taken Card is glowing, if any. */
	let current: Change | null = null;
	const run = () => {
		for (
			current ??= queue.shift() ?? null;
			current;
			current = queue.shift() ?? null
		) {
			const change = current;
			const taken = change.events.find(
				(event) =>
					event.kind === "draw" &&
					event.seat !== you &&
					event.from.kind === "agora",
			);
			if (take > 0 && taken?.kind === "draw" && taken.from.kind === "agora") {
				table.setOpponent({ busy: true, takes: taken.from.slot });
				table.later(take, () => {
					current = null;
					table.setOpponent({ busy: false, takes: null });
					table.show(change.view, change.events);
					run();
				});
				return;
			}
			table.show(change.view, change.events);
		}
	};
	return {
		arrive: (view: PlayerView, events: SeenEvent[]) => {
			queue.push({ view, events });
			if (!current) run();
		},
		resume: run,
	};
};

// The drivers stay subscribed to their session for as long as their game
// lasts: the table is put away and started again (React does so in
// development), and it must not miss a change meanwhile. A rematch deals a
// new game on a new table, and the old table's driver stops.

/**
 * Calls `listener` after each change of the session's game, and stops once a
 * rematch deals the next game: that one has a table of its own.
 */
const followGame = (
	session: HostSession | GuestSession,
	listener: (events: SeenEvent[]) => void,
) => {
	const { game } = session;
	const stop = session.subscribe((events) => {
		if (session.game !== game) stop();
		else listener(events);
	});
};

/** The Host's table: its moves are made at once, by its own session. */
const hostDriver =
	(session: HostSession, take: number) =>
	(table: TableControl): TableDriver => {
		const { arrive, resume } = pacer(table, hostSeat, take);
		followGame(session, (events) => {
			table.setLocked(session.status !== "playing");
			const { view } = session;
			if (view && events.length > 0) arrive(view, events);
		});
		return {
			move: (move) => {
				try {
					session.move(intentOf(move));
					return true;
				} catch (error) {
					if (error instanceof IllegalMoveError) return false;
					throw error;
				}
			},
			start: resume,
		};
	};

/**
 * The Guest's table: each move is sent to the Host and stays pending,
 * the table locked, until the Host's snapshot confirms it (or the Host
 * turns it down).
 */
const guestDriver =
	(session: GuestSession, take: number) =>
	(table: TableControl): TableDriver => {
		const { arrive, resume } = pacer(table, guestSeat, take);
		let shown = session.sequence;
		followGame(session, (events) => {
			table.setLocked(session.status !== "playing");
			table.setPending(session.pending !== null);
			const { view } = session;
			if (view && session.sequence !== shown) {
				shown = session.sequence;
				arrive(view, events);
			}
		});
		return {
			move: (move) => {
				session.move(intentOf(move));
				return session.pending !== null;
			},
			start: resume,
		};
	};

/** What a Room's page shows before its session says anything. */
const firstState: RoomState = {
	role: "guest",
	phase: "connecting",
	stillTrying: false,
	unreached: null,
	endReason: null,
	table: null,
	game: 0,
	rematch: "none",
};

const createRoom = ({
	roomId,
	role,
	network,
	createSeed,
	rules,
	version,
	take = humanTiming.take,
	playSound,
}: RoomOptions): Room => {
	const store = createStore<RoomState>()(() => ({ ...firstState, role }));
	const shared = { clock: browserClock, timeouts: roomTimeouts, version };
	let closed = false;

	/**
	 * Follows a session: how the Room stands, and each game on a table of its
	 * own, put up the first time the session sees that game.
	 */
	const follow = (
		session: HostSession | GuestSession,
		you: Seat,
		drive: (table: TableControl) => TableDriver,
	) => {
		const show = () => {
			const { status, view, game, rematch } = session;
			const shown = store.getState();
			if (view && game !== shown.game) {
				shown.table?.getState().dispose();
				const locked = status !== "playing";
				store.setState({
					table: createTableGame({ you, view, drive, locked, playSound }),
					game,
				});
			}
			const { stillTrying, unreached, endReason } = session;
			store.setState({
				phase: status,
				stillTrying,
				unreached,
				endReason,
				rematch,
			});
		};
		session.subscribe(show);
		show();
	};

	const openHost = () => {
		const session = createHostSession({
			...shared,
			transport: network.host(roomId),
			keep: keepHostedGame(roomId),
			createSeed,
			rules,
		});
		follow(session, hostSeat, hostDriver(session, take));
		return {
			session,
			keepWaiting: session.keepWaiting,
			stopHosting: takeRoomOver(roomId, session.handOver),
		};
	};
	const openGuest = () => {
		const session = createGuestSession({
			...shared,
			transport: network.guest(roomId),
			keep: keepGuestToken(roomId),
		});
		follow(session, guestSeat, guestDriver(session, take));
		// Only the Host is asked: a Guest can't tell which side dropped.
		return { session, keepWaiting: () => {}, stopHosting: () => {} };
	};
	const { session, keepWaiting, stopHosting } =
		role === "host" ? openHost() : openGuest();

	const rematchActions = {
		offer: session.offerRematch,
		accept: session.acceptRematch,
		decline: session.declineRematch,
		cancel: session.cancelRematch,
	} satisfies Record<RematchAction, () => void>;

	return {
		store,
		rematch: (action) => rematchActions[action](),
		keepWaiting,
		wake: session.wake,
		close: () => {
			if (closed) return;
			closed = true;
			const { table, game, phase, endReason } = store.getState();
			table?.getState().dispose();
			stopHosting();
			session.leave();
			// A Room whose game this Host leaves is gone for good: an opponent
			// still reconnecting must not land in a new game there. One that
			// couldn't be reclaimed, or goes on in another tab, isn't gone.
			const lives = phase === "handedOver" || endReason === "roomLost";
			if (role === "host" && game > 0 && !lives) forgetHostedRoom(roomId);
		},
	};
};

export { createRoom, firstState };
export type { Room, RoomOptions, RoomPhase, RoomRole, RoomState };
