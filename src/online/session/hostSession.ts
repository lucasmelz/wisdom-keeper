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
import { type Clock, type RoomTimeouts, createTimer } from "./clock";
import type { Keep } from "./keep";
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
import { createSignalling } from "./signalling";
import type { ConnectionReport, EndReason } from "./status";
import type { Connection, HostTransport } from "./transport";

// The Host's side of a Room. It keeps the whole game, takes one Guest, checks
// each of the Guest's intents with the engine, and after every change sends
// the Guest what its seat may see. It also keeps the game where a refresh
// doesn't lose it, and waits for a Guest that drops.

/**
 * - `connecting`: reaching the signalling server for the first time.
 * - `couldNotConnect`: it never answered.
 * - `waiting`: the Room is open and no Guest has joined yet.
 * - `playing`: the Guest is here and the game is on, or over.
 * - `versionsDiffer`: the Guest speaks another protocol version, so the game
 *   doesn't start.
 * - `reconnecting`: the Guest is away because this side is: it refreshed, or
 *   lost the signalling server too.
 * - `opponentReconnecting`: the Guest is away, for a moment so far.
 * - `opponentDisconnected`: it stayed away. Keep waiting, or end the game?
 * - `opponentAwaited`: the Host keeps waiting, for as long as it likes.
 * - `ended`: the Guest ended the game, or the Room couldn't be reclaimed.
 * - `handedOver`: another page of this browser hosts the Room now.
 */
type HostStatus =
	| "connecting"
	| "couldNotConnect"
	| "waiting"
	| "playing"
	| "versionsDiffer"
	| "reconnecting"
	| "opponentReconnecting"
	| "opponentDisconnected"
	| "opponentAwaited"
	| "ended"
	| "handedOver";

/** Everything a refreshed Host needs to carry on with its game. */
type HostedGame = {
	/** The seed the game was dealt from, to deal it again when looking into it. */
	seed: number;
	state: GameState;
	/** The last snapshot's number. */
	sequence: number;
	/** The Room's games so far, this one included. */
	game: number;
	/** The token of the one Guest who may come back. */
	guestToken: string;
};

type HostSessionOptions = {
	transport: HostTransport;
	clock: Clock;
	timeouts: RoomTimeouts;
	/** Where the game is kept across a refresh: one kept there is resumed. */
	keep: Keep<HostedGame>;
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
	/** Waits on for an opponent that disconnected, with no limit. */
	keepWaiting: () => void;
	/**
	 * Leaves the Room to another page of this browser, which goes on with the
	 * game this one kept. The Guest finds it there by dialling again.
	 */
	handOver: () => void;
	/**
	 * Calls `listener` after every change, with the events behind it as the
	 * Host may see them (none for a change of status). Returns an unsubscribe.
	 */
	subscribe: (listener: (events: SeenEvent[]) => void) => () => void;
} & ConnectionReport &
	RematchControls;

/** A fresh seed from the browser's cryptographic random numbers. */
const randomSeed = (): number =>
	crypto.getRandomValues(new Uint32Array(1))[0] as number;

const createHostSession = ({
	transport,
	clock,
	timeouts,
	keep,
	createSeed = randomSeed,
	rules = defaultRules,
	version = protocolVersion,
}: HostSessionOptions): HostSession => {
	/** The game and everything kept with it, once one is on. */
	let hosted = keep.load();
	const over = () => hosted?.state.result != null;
	let status: HostStatus =
		hosted === null ? "connecting" : over() ? "playing" : "reconnecting";
	let stillTrying = false;
	let endReason: EndReason | null = null;
	/** The Guest's connection, while it is in the Room. */
	let guest: Connection | null = null;
	/** A visitor with another version, while its connection lasts. */
	let mismatched: Connection | null = null;
	/** The Host chose to keep waiting for the Guest that is away now. */
	let keepsWaiting = false;
	const listeners = new Set<(events: SeenEvent[]) => void>();

	const slow = createTimer(clock);
	const giveUp = createTimer(clock);
	const grace = createTimer(clock);

	/** Tells the Host's own listeners about a change. */
	const notify = (events: SeenEvent[]) => {
		for (const listener of listeners) listener(events);
	};
	const become = (next: HostStatus) => {
		if (status === next) return;
		status = next;
		notify([]);
	};

	const send = (connection: Connection, message: HostMessage) =>
		connection.send(message);

	/**
	 * Sends the Guest the table as it may see it. `answers` is the id of the
	 * Guest's intent behind the change, if any.
	 */
	const sendSnapshot = (events: GameEvent[], answers: number | null) => {
		if (!guest || !hosted) return;
		send(guest, {
			type: "snapshot",
			sequence: hosted.sequence,
			game: hosted.game,
			view: playerView(hosted.state, guestSeat),
			events: seenBy(events, guestSeat),
			answers,
		});
	};

	/** The game changed: keeps it first, then tells both sides. */
	const changed = (
		next: HostedGame,
		events: GameEvent[],
		answers: number | null = null,
	) => {
		hosted = next;
		keep.save(next);
		sendSnapshot(events, answers);
		notify(seenBy(events, hostSeat));
	};

	/** Deals the Room's next game, to the Guest with this token. */
	const start = (guestToken: string) => {
		const seed = createSeed();
		status = "playing";
		rematch.reset();
		changed(
			{
				seed,
				state: createGame(seed, rules),
				sequence: (hosted?.sequence ?? 0) + 1,
				game: (hosted?.game ?? 0) + 1,
				guestToken,
			},
			[],
		);
	};

	const rematch = createRematch({
		send: (action: RematchAction) => {
			if (guest) send(guest, { type: "rematch", action });
		},
		over,
		agreed: () => {
			if (hosted) start(hosted.guestToken);
		},
		// The game didn't change: the Guest hears of a rematch from its
		// messages, and only the Host's own screen needs telling.
		changed: () => notify([]),
	});

	/** Applies a move for one seat; throws if it isn't legal. */
	const apply = (seat: Seat, intent: Intent, answers: number | null) => {
		if (!hosted) throw new Error("The game hasn't started");
		const { state, events } = applyMove(hosted.state, { ...intent, seat });
		changed(
			{ ...hosted, state, sequence: hosted.sequence + 1 },
			events,
			answers,
		);
	};

	/** Leaves the network for good: nothing more is heard or sent. */
	const stop = () => {
		for (const timer of [slow, giveUp, grace]) timer.stop();
		signalling.stop();
		guest = null;
		transport.close();
	};
	const end = (reason: EndReason) => {
		stop();
		endReason = reason;
		become("ended");
	};

	/** The game is on and its Guest isn't here: says whose side that is on. */
	const guestAway = () => {
		grace.stop();
		if (over()) {
			// On the ledger there is no game to wait for: the Guest has left,
			// unless it comes back.
			become("playing");
			rematch.left();
		} else if (!signalling.up) become("reconnecting");
		else if (keepsWaiting) become("opponentAwaited");
		else {
			become("opponentReconnecting");
			grace.start(timeouts.opponentGraceFor, () =>
				become("opponentDisconnected"),
			);
		}
	};

	const signalling = createSignalling({
		clock,
		timeouts,
		open: ({ open, lost }) => transport.open({ open, lost, accept }),
		reached: () => {
			slow.stop();
			giveUp.stop();
			stillTrying = false;
			if (status === "connecting") become("waiting");
			else if (hosted && !guest && status !== "versionsDiffer") guestAway();
		},
		lost: () => {
			// The server only introduces visitors: a Guest already here stays.
			if (hosted && !guest && status !== "versionsDiffer") guestAway();
		},
	});

	/** A visitor says which version it speaks, and who it is. */
	const admit = (connection: Connection, speaks: number, token: string) => {
		const taken = hosted !== null;
		if (hosted && hosted.guestToken !== token) {
			// No spectators, no second Guest.
			send(connection, { type: "roomFull" });
			connection.close();
			return;
		}
		// The same Guest on another page, or back before its old connection
		// was missed: the new one counts.
		if (guest) {
			send(guest, { type: "roomFull" });
			guest.close();
			guest = null;
		}
		send(connection, { type: "hello", version });
		if (speaks !== version) {
			mismatched = connection;
			grace.stop();
			become("versionsDiffer");
			return;
		}
		guest = connection;
		mismatched = null;
		if (!taken) {
			start(token);
			return;
		}
		grace.stop();
		keepsWaiting = false;
		status = "playing";
		rematch.reset();
		sendSnapshot([], null);
		notify([]);
	};

	const fromGuest = (connection: Connection, data: unknown) => {
		const message = readGuestMessage(data);
		if (!message) return;
		if (message.type === "hello") {
			// Over the Guest's own connection, it only asks how things stand.
			if (connection === guest) sendSnapshot([], null);
			else if (connection !== mismatched)
				admit(connection, message.version, message.token);
			return;
		}
		if (connection !== guest) return;
		switch (message.type) {
			case "intent":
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
				rematch.heard(message.action);
				return;
			case "leave":
				keep.forget();
				if (over()) rematch.left();
				else end("opponentEnded");
				return;
		}
	};

	const accept = (connection: Connection) => {
		const gone = () => {
			if (connection === guest) {
				guest = null;
				guestAway();
			} else if (connection === mismatched) {
				// It may come back refreshed.
				mismatched = null;
				if (hosted) guestAway();
				else become("waiting");
			}
		};
		return {
			// The visitor says hello first, and gets its answer then.
			open: () => {},
			receive: (data: unknown) => fromGuest(connection, data),
			close: gone,
			error: gone,
		};
	};

	if (hosted === null) {
		slow.start(timeouts.signallingStillTryingAfter, () => {
			stillTrying = true;
			notify([]);
		});
		giveUp.start(timeouts.signallingGiveUpAfter, () => {
			stop();
			become("couldNotConnect");
		});
	} else if (over())
		// Nobody to offer a rematch to, unless the Guest comes back.
		rematch.left();
	else giveUp.start(timeouts.reclaimGiveUpAfter, () => end("roomLost"));
	signalling.reach();

	return {
		get status() {
			return status;
		},
		get stillTrying() {
			return stillTrying;
		},
		get unreached() {
			return status === "couldNotConnect" ? "server" : null;
		},
		get endReason() {
			return endReason;
		},
		get view() {
			return hosted && playerView(hosted.state, hostSeat);
		},
		get state() {
			return hosted?.state ?? null;
		},
		get game() {
			return hosted?.game ?? 0;
		},
		get rematch() {
			return rematch.status;
		},
		move: (intent) => {
			if (status !== "playing") throw new Error("The game isn't on");
			apply(hostSeat, intent, null);
		},
		keepWaiting: () => {
			if (status !== "opponentDisconnected") return;
			keepsWaiting = true;
			become("opponentAwaited");
		},
		handOver: () => {
			if (status === "ended") return;
			stop();
			become("handedOver");
		},
		wake: signalling.reach,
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
			// A Room that couldn't be reclaimed may still be, on another try, and
			// one handed over goes on elsewhere.
			if (endReason !== "roomLost" && status !== "handedOver") keep.forget();
			stop();
		},
	};
};

export { createHostSession };
export type { HostSession, HostSessionOptions, HostStatus, HostedGame };
