import { type StoreApi, createStore } from "zustand/vanilla";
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
import type { RoomNetwork } from "./network";
import { type GuestSession, createGuestSession } from "./session/guestSession";
import { type HostSession, createHostSession } from "./session/hostSession";
import {
	type Intent,
	type RematchAction,
	guestSeat,
	hostSeat,
} from "./session/protocol";
import type { RematchStatus } from "./session/rematch";

// One Room as a browser tab's page drives it: it reaches the network, runs
// the Host's or the Guest's session over it, and once the game is on, shows
// it on a table store like a game against the Computer.

/** Who this tab is in the Room: whoever opened it, or whoever joined it. */
type RoomRole = "host" | "guest";

/**
 * - `connecting`: reaching the signalling server.
 * - `waiting` (Host): the Room is open and its link can be shared.
 * - `joining` (Guest): reaching the Room's Host.
 * - `playing`: the game is on, on `table`.
 * - `roomFull` (Guest): the Room already has its Guest.
 * - `versionsDiffer`: the two sides speak different protocol versions.
 */
type RoomPhase =
	| "connecting"
	| "waiting"
	| "joining"
	| "playing"
	| "roomFull"
	| "versionsDiffer";

type RoomState = {
	role: RoomRole;
	phase: RoomPhase;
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
	/** Leaves the Room: tells the opponent, then closes the network. */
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
	const store = createStore<RoomState>()(() => ({
		role,
		phase: "connecting",
		table: null,
		game: 0,
		rematch: "none",
	}));
	let closed = false;
	/** The session, once there is one: the Host's or the Guest's. */
	let session: (HostSession | GuestSession) | null = null;

	/**
	 * Follows the session: its phase and rematch, and each game on a table of
	 * its own, put up the first time the session sees that game.
	 */
	const showSession = (
		you: Seat,
		drive: (table: TableControl) => TableDriver,
	) => {
		if (!session) return;
		const { status, view, game, rematch } = session;
		const shown = store.getState();
		if (status === "playing" && view && game !== shown.game) {
			shown.table?.getState().dispose();
			store.setState({
				table: createTableGame({ you, view, drive, playSound }),
				game,
			});
		}
		store.setState({ phase: status, rematch });
	};

	const host = async () => {
		const transport = await network.openHost(roomId);
		if (closed) return;
		const hosting = createHostSession({
			transport,
			createSeed,
			rules,
			version,
		});
		session = hosting;
		// Each game's table has a driver of its own, subscribed to the session.
		const follow = () => showSession(hostSeat, hostDriver(hosting, take));
		hosting.subscribe(follow);
		follow();
	};

	const guest = async () => {
		const transport = await network.openGuest(roomId);
		if (closed) return;
		const joining = createGuestSession({ transport, version });
		session = joining;
		const follow = () => showSession(guestSeat, guestDriver(joining, take));
		joining.subscribe(follow);
		follow();
	};

	(role === "host" ? host() : guest()).catch(() => {
		// The signalling server or the network failed: the Room stays
		// Connecting. Couldn't connect and its timeouts come with #40.
	});

	const rematchActions = {
		offer: (room) => room.offerRematch(),
		accept: (room) => room.acceptRematch(),
		decline: (room) => room.declineRematch(),
		cancel: (room) => room.cancelRematch(),
	} satisfies Record<RematchAction, (room: HostSession | GuestSession) => void>;

	return {
		store,
		rematch: (action) => {
			if (session) rematchActions[action](session);
		},
		close: () => {
			if (closed) return;
			closed = true;
			store.getState().table?.getState().dispose();
			session?.leave();
			network.close();
		},
	};
};

export { createRoom };
export type { Room, RoomOptions, RoomPhase, RoomRole, RoomState };
