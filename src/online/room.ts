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
import { type Intent, guestSeat, hostSeat } from "./session/protocol";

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
};

type Room = {
	store: StoreApi<RoomState>;
	/** Leaves the Room: closes the session and the network. */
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

// The drivers stay subscribed to their session as long as it lives: the
// table is put away and started again (React does so in development), and
// it must not miss a change meanwhile. The session ends with the Room.

/** The Host's table: its moves are made at once, by its own session. */
const hostDriver =
	(session: HostSession, take: number) =>
	(table: TableControl): TableDriver => {
		const { arrive, resume } = pacer(table, hostSeat, take);
		session.subscribe((events) => {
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
		session.subscribe((events) => {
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
	}));
	let closed = false;
	let closeSession = () => {};

	/** Puts the game on a table, the first time the session sees it. */
	const showTable = (
		you: Seat,
		view: PlayerView | null,
		drive: (table: TableControl) => TableDriver,
	) => {
		if (store.getState().table || !view) return;
		store.setState({
			table: createTableGame({ you, view, drive, playSound }),
		});
	};

	const host = async () => {
		const transport = await network.openHost(roomId);
		if (closed) return;
		const session = createHostSession({
			transport,
			createSeed,
			rules,
			version,
		});
		const update = () => {
			store.setState({ phase: session.status });
			if (session.status === "playing")
				showTable(hostSeat, session.view, hostDriver(session, take));
		};
		session.subscribe(update);
		update();
	};

	const guest = async () => {
		const transport = await network.openGuest(roomId);
		if (closed) return;
		const session = createGuestSession({ transport, version });
		closeSession = session.close;
		const update = () => {
			store.setState({ phase: session.status });
			if (session.status === "playing")
				showTable(guestSeat, session.view, guestDriver(session, take));
		};
		session.subscribe(update);
		update();
	};

	(role === "host" ? host() : guest()).catch(() => {
		// The signalling server or the network failed: the Room stays
		// Connecting. Couldn't connect and its timeouts come with #40.
	});

	return {
		store,
		close: () => {
			if (closed) return;
			closed = true;
			store.getState().table?.getState().dispose();
			closeSession();
			network.close();
		},
	};
};

export { createRoom };
export type { Room, RoomOptions, RoomPhase, RoomRole, RoomState };
