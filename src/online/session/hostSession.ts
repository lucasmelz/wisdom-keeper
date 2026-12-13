import {
	type GameEvent,
	type GameState,
	IllegalMoveError,
	type PlayerView,
	type RulesConfig,
	type Seat,
	applyMove,
	createGame,
	defaultRules,
	playerView,
} from "../../engine";
import {
	type HostMessage,
	type Intent,
	type RematchAction,
	type SeenEvent,
	guestSeat,
	hostSeat,
	protocolVersion,
	readGuestMessage,
	seenBy,
} from "./protocol";
import { type RematchControls, createRematch } from "./rematch";
import type { Connection, HostTransport } from "./transport";

// The Host's side of a Room. It keeps the whole game, takes one Guest, checks
// each of the Guest's intents with the engine, and after every change sends
// the Guest what its seat may see.

/**
 * - `waiting`: the Room is open and no Guest has joined yet.
 * - `playing`: the Guest joined and the game is on.
 * - `versionsDiffer`: the Guest speaks another protocol version, so the game
 *   doesn't start.
 */
type HostStatus = "waiting" | "playing" | "versionsDiffer";

type HostSessionOptions = {
	transport: HostTransport;
	/** The game's seed. Never sent: only the Host may know the Deck order. */
	createSeed?: () => number;
	rules?: RulesConfig;
	/** The protocol version to speak; only tests change it. */
	version?: number;
};

type HostSession = {
	readonly status: HostStatus;
	/** The Host's own view of the table, once the game is on. */
	readonly view: PlayerView | null;
	/**
	 * The whole game, once it is on, for the Host to keep. It holds the Deck
	 * order and both Hands: never show it or send it to the Guest.
	 */
	readonly state: GameState | null;
	/**
	 * Makes one of the Host's own moves. Throws an `IllegalMoveError` for a
	 * move the Host may not make now.
	 */
	move: (intent: Intent) => void;
	/**
	 * Calls `listener` after every change, with the events behind it as the
	 * Host may see them (none for a change of status). Returns an unsubscribe.
	 */
	subscribe: (listener: (events: SeenEvent[]) => void) => () => void;
} & RematchControls;

/** A fresh seed from the browser's cryptographic random numbers. */
const randomSeed = (): number =>
	crypto.getRandomValues(new Uint32Array(1))[0] as number;

const createHostSession = ({
	transport,
	createSeed = randomSeed,
	rules = defaultRules,
	version = protocolVersion,
}: HostSessionOptions): HostSession => {
	let status: HostStatus = "waiting";
	let state: GameState | null = null;
	let sequence = 0;
	let game = 0;
	/** The connection that came first: the Room's Guest. */
	let guest: Connection | null = null;
	const listeners = new Set<(events: SeenEvent[]) => void>();

	/** Tells the Host's own listeners about a change. */
	const notify = (events: SeenEvent[]) => {
		for (const listener of listeners) listener(events);
	};

	const send = (connection: Connection, message: HostMessage) =>
		connection.send(message);

	/**
	 * Tells both sides about a change, each as it may see it. `answers` is the
	 * id of the Guest's intent behind it, if any.
	 */
	const changed = (events: GameEvent[], answers: number | null = null) => {
		if (guest && state) {
			sequence += 1;
			send(guest, {
				type: "snapshot",
				sequence,
				game,
				view: playerView(state, guestSeat),
				events: seenBy(events, guestSeat),
				answers,
			});
		}
		notify(seenBy(events, hostSeat));
	};

	const start = () => {
		state = createGame(createSeed(), rules);
		game += 1;
		status = "playing";
		rematch.reset();
		changed([]);
	};

	const rematch = createRematch({
		send: (action: RematchAction) => {
			if (guest) send(guest, { type: "rematch", action });
		},
		over: () => state?.result != null,
		agreed: start,
		// The game didn't change: the Guest hears of a rematch from its
		// messages, and only the Host's own screen needs telling.
		changed: () => notify([]),
	});

	/** Applies a move for one seat; throws if it isn't legal. */
	const apply = (seat: Seat, intent: Intent, answers: number | null) => {
		if (!state) throw new Error("The game hasn't started");
		const result = applyMove(state, { ...intent, seat });
		state = result.state;
		changed(result.events, answers);
	};

	const fromGuest = (connection: Connection, data: unknown) => {
		const message = readGuestMessage(data);
		if (!message) return;
		switch (message.type) {
			case "hello":
				if (status !== "waiting") return;
				if (message.version !== version) {
					status = "versionsDiffer";
					changed([]);
					return;
				}
				start();
				return;
			case "intent":
				if (status !== "playing") return;
				try {
					apply(guestSeat, message.intent, message.id);
				} catch (error) {
					if (!(error instanceof IllegalMoveError)) throw error;
					send(connection, {
						type: "rejected",
						answers: message.id,
						reason: error.reason,
					});
				}
				return;
			case "rematch":
				if (status === "playing") rematch.heard(message.action);
				return;
			case "leave":
				if (status === "playing") rematch.left();
				return;
		}
	};

	transport.listen((connection) => ({
		open: () => {
			if (guest) {
				// The Room already has its Guest: no spectators, no second Guest.
				send(connection, { type: "roomFull" });
				connection.close();
				return;
			}
			guest = connection;
			send(connection, { type: "hello", version });
		},
		receive: (data) => {
			if (connection === guest) fromGuest(connection, data);
		},
		close: () => {
			if (connection !== guest) return;
			// On the ledger, a Guest whose connection closed has left the Room,
			// even if its leave never arrived.
			if (state?.result != null) rematch.left();
			// A Guest that leaves before the game starts frees the Room, even one
			// with another version: it may come back refreshed. Once the game is
			// on, its seat stays taken (rejoining comes with #40).
			if (state !== null) return;
			guest = null;
			if (status === "waiting") return;
			status = "waiting";
			changed([]);
		},
		// Connection problems and their Room states come with #40.
		error: () => {},
	}));

	return {
		get status() {
			return status;
		},
		get view() {
			return state && playerView(state, hostSeat);
		},
		get state() {
			return state;
		},
		get game() {
			return game;
		},
		get rematch() {
			return rematch.status;
		},
		move: (intent) => {
			if (status !== "playing") throw new Error("The game isn't on");
			apply(hostSeat, intent, null);
		},
		subscribe: (listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		offerRematch: () => rematch.act("offer"),
		acceptRematch: () => rematch.act("accept"),
		declineRematch: () => rematch.act("decline"),
		cancelRematch: () => rematch.act("cancel"),
		leave: () => {
			if (guest) send(guest, { type: "leave" });
			transport.close();
		},
	};
};

export { createHostSession };
export type { HostSession, HostSessionOptions, HostStatus };
