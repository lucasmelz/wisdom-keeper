import type { IllegalMoveReason, PlayerView } from "../../engine";
import {
	type Clock,
	type RoomTimeouts,
	type Timer,
	createTimer,
} from "./clock";
import type { Keep } from "./keep";
import {
	type GuestMessage,
	type HostMessage,
	type Intent,
	type SeenEvent,
	protocolVersion,
} from "./protocol";
import { type RematchControls, createRematch } from "./rematch";
import { createSignalling } from "./signalling";
import type { ConnectionReport, EndReason, Unreached } from "./status";
import type { Connection, GuestTransport } from "./transport";

// The Guest's side of a Room. It never holds the game: it shows the last
// snapshot the Host sent and asks the Host to make its moves, never guessing
// their outcome. When it loses the Host it dials again, and proves with its
// token that it is the same Guest.

/**
 * - `connecting`: reaching the signalling server for the first time.
 * - `joining`: reaching the Host, until the first snapshot arrives.
 * - `couldNotConnect`: the server never answered, or the Host is there but
 *   the two browsers can't reach each other.
 * - `roomNotFound`: no Host has this Room's id.
 * - `playing`: the game is on, or over.
 * - `roomFull`: the Room already has its Guest.
 * - `versionsDiffer`: the Host speaks another protocol version.
 * - `reconnecting`: the Host is out of reach, and this side keeps dialling.
 *   It can't tell whose connection dropped.
 * - `ended`: the Host ended the game, or wasn't found again in time.
 */
type GuestStatus =
	| "connecting"
	| "joining"
	| "couldNotConnect"
	| "roomNotFound"
	| "playing"
	| "roomFull"
	| "versionsDiffer"
	| "reconnecting"
	| "ended";

type GuestSessionOptions = {
	transport: GuestTransport;
	clock: Clock;
	timeouts: RoomTimeouts;
	/**
	 * Where the Guest's token is kept across a refresh: with one kept there,
	 * this Guest was in the Room before, and rejoins.
	 */
	keep: Keep<string>;
	/** The protocol version to speak; only tests change it. */
	version?: number;
};

type GuestSession = {
	readonly status: GuestStatus;
	/** The Guest's view of the table from the last snapshot. */
	readonly view: PlayerView | null;
	/** The last snapshot's number, 0 before the first. */
	readonly sequence: number;
	/** The intent sent and not yet answered by the Host. */
	readonly pending: Intent | null;
	/** Why the Host turned down the last intent, until the next one. */
	readonly rejected: IllegalMoveReason | null;
	/**
	 * Asks the Host to make a move. Ignored while another is pending or the
	 * game isn't on.
	 */
	move: (intent: Intent) => void;
	/**
	 * Calls `listener` after every change, with the events behind it (none
	 * for a change that wasn't a move). Returns an unsubscribe.
	 */
	subscribe: (listener: (events: SeenEvent[]) => void) => () => void;
} & ConnectionReport &
	RematchControls;

/** One dial to the Host, and the connection it may become. */
type Dial = {
	connection: Connection | null;
	/** Runs out when a rejoining Guest has waited on it for long enough. */
	giveUp: Timer;
	/** True once the Host took this Guest in: its snapshot arrived. */
	seated: boolean;
};

/** A token nobody can guess: whoever has it is this Room's Guest. */
const randomToken = (): string =>
	Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");

const createGuestSession = ({
	transport,
	clock,
	timeouts,
	keep,
	version = protocolVersion,
}: GuestSessionOptions): GuestSession => {
	const kept = keep.load();
	const token = kept ?? randomToken();
	/** True once this Guest has (or had) its seat: it rejoins, not joins. */
	let known = kept !== null;
	let status: GuestStatus = known ? "reconnecting" : "connecting";
	let stillTrying = false;
	let unreached: Unreached | null = null;
	let endReason: EndReason | null = null;
	let view: PlayerView | null = null;
	let sequence = 0;
	let game = 0;
	let pending: Intent | null = null;
	/** The id of the pending intent; each intent gets the next one. */
	let pendingId = 0;
	let rejected: IllegalMoveReason | null = null;
	/** The dials on their way. The first to open is the one that counts. */
	const dialling = new Set<Dial>();
	/** The dial that opened: the connection in use. */
	let line: Dial | null = null;
	/** True when the last dial found no Host with this Room's id. */
	let hostMissing = false;
	/** True once this side is done with the network. */
	let stopped = false;
	const listeners = new Set<(events: SeenEvent[]) => void>();

	const slow = createTimer(clock);
	/** Runs out when the signalling server, or then the Host, isn't reached. */
	const giveUp = createTimer(clock);
	const notFound = createTimer(clock);
	const redial = createTimer(clock);
	const rejoinGiveUp = createTimer(clock);
	const wakeAnswer = createTimer(clock);

	const changed = (events: SeenEvent[]) => {
		for (const listener of listeners) listener(events);
	};
	const become = (next: GuestStatus) => {
		if (status === next) return;
		status = next;
		changed([]);
	};
	const over = () => view?.result != null;

	const stopTimers = () => {
		for (const timer of [
			slow,
			giveUp,
			notFound,
			redial,
			rejoinGiveUp,
			wakeAnswer,
		])
			timer.stop();
	};
	/** Leaves the network for good, and forgets a seat it never had. */
	const stop = () => {
		stopped = true;
		stopTimers();
		signalling.stop();
		dropDials();
		line?.giveUp.stop();
		// The transport closes it once the last message is out.
		line = null;
		if (!known) keep.forget();
		transport.close();
	};
	const finish = (last: GuestStatus) => {
		stop();
		become(last);
	};
	const end = (reason: EndReason) => {
		endReason = reason;
		finish("ended");
	};
	const couldNotConnect = (who: Unreached) => {
		unreached = who;
		finish("couldNotConnect");
	};

	const rematch = createRematch({
		send: (action) => send({ type: "rematch", action }),
		over,
		// The Host deals the new game; its snapshot follows.
		agreed: () => {},
		changed: () => changed([]),
	});

	const send = (message: GuestMessage) => line?.connection?.send(message);

	/** Drops a dial or the connection in use, without another word. */
	const hangUp = (dial: Dial | null) => {
		if (!dial) return;
		dialling.delete(dial);
		dial.giveUp.stop();
		if (line === dial) {
			line = null;
			wakeAnswer.stop();
		}
		dial.connection?.close();
	};
	const dropDials = () => {
		for (const dial of [...dialling]) hangUp(dial);
	};

	/** Dials the Host, once the signalling server is there. */
	const dial = () => {
		redial.stop();
		if (!signalling.up) {
			signalling.reach();
			return;
		}
		const mine: Dial = {
			connection: null,
			giveUp: createTimer(clock),
			seated: false,
		};
		const live = () => line === mine || dialling.has(mine);
		/** The dial failed, or its connection closed. */
		const gone = (missing: boolean) => {
			if (!live()) return;
			hangUp(mine);
			hostMissing = missing;
			lost(mine.seated);
		};
		/** A rejoining Guest has other dials to try. */
		const waitOnIt = () => {
			if (known)
				mine.giveUp.start(timeouts.rejoinDialGiveUpAfter, () => gone(false));
		};
		dialling.add(mine);
		waitOnIt();
		// A dial may go to a Host's page that just went away, and nobody hears
		// of it. So the next one doesn't wait for this one to fail.
		if (known) redial.start(timeouts.rejoinRedialEvery, dial);
		mine.connection = transport.connect({
			open: () => {
				if (!dialling.has(mine)) return;
				dialling.delete(mine);
				dropDials();
				redial.stop();
				line = mine;
				waitOnIt();
				// Kept before the Host hears it: from then on the seat is its.
				keep.save(token);
				send({ type: "hello", version, token });
			},
			// The Host keeps the game, and is trusted with the shape of its messages.
			receive: (data) => {
				if (line !== mine) return;
				wakeAnswer.stop();
				fromHost(mine, data as HostMessage);
			},
			close: () => gone(false),
			error: ({ kind }) => gone(kind === "hostMissing"),
		});
	};

	/** There is no connection, or no longer: dials again, for as long as fits. */
	const lost = (atOnce = false) => {
		if (stopped || status === "versionsDiffer") return;
		if (known) {
			startRejoining();
			// On the ledger there is no game to wait for: the Host has left,
			// unless it comes back.
			if (over()) rematch.left();
			else become("reconnecting");
		} else if (hostMissing && !notFound.running) {
			finish("roomNotFound");
			return;
		}
		if (atOnce) dial();
		else if (!redial.running) redial.start(timeouts.rejoinRedialEvery, dial);
	};

	/** Gives rejoining its time, unless it is running already. */
	const startRejoining = () => {
		if (rejoinGiveUp.running) return;
		rejoinGiveUp.start(timeouts.rejoinGiveUpAfter, () => {
			if (over()) stop();
			else end("opponentLost");
		});
	};

	const signalling = createSignalling({
		clock,
		timeouts,
		open: transport.open,
		reached: () => {
			if (status === "connecting") {
				slow.stop();
				stillTrying = false;
				notFound.start(timeouts.newGuestGiveUpAfter, () => {
					if (hostMissing) finish("roomNotFound");
				});
				giveUp.start(timeouts.peerOpenGiveUpAfter, () =>
					couldNotConnect("opponent"),
				);
				become("joining");
			}
			if (!line && !redial.running) dial();
		},
		// The server only introduces the two browsers: a connection lives on.
		lost: () => {},
	});

	const fromHost = (mine: Dial, message: HostMessage) => {
		switch (message.type) {
			case "hello":
				if (message.version === version) return;
				// The connection stays, so the Host says so too while it lasts.
				stopTimers();
				mine.giveUp.stop();
				if (!known) keep.forget();
				become("versionsDiffer");
				return;
			case "snapshot":
				if (status === "versionsDiffer") return;
				if (!mine.seated) {
					// In the Room, or back in it. An intent or an offer from before
					// the drop went with the old connection.
					stopTimers();
					mine.giveUp.stop();
					mine.seated = true;
					known = true;
					pending = null;
					rematch.reset();
				}
				view = message.view;
				sequence = message.sequence;
				if (message.game !== game) {
					game = message.game;
					rematch.reset();
				}
				// A snapshot from the Host's own move doesn't answer the intent.
				if (message.answers === pendingId) pending = null;
				status = "playing";
				changed(message.events);
				return;
			case "rejected":
				if (!pending || message.answers !== pendingId) return;
				pending = null;
				rejected = message.reason;
				changed([]);
				return;
			case "roomFull":
				// The seat is someone else's, or this Guest's on another page,
				// which has the token now.
				if (!mine.seated) known = false;
				finish("roomFull");
				return;
			case "rematch":
				rematch.heard(message.action);
				return;
			case "leave":
				keep.forget();
				if (over()) {
					stop();
					rematch.left();
				} else end("opponentEnded");
				return;
		}
	};

	if (known) startRejoining();
	else {
		slow.start(timeouts.signallingStillTryingAfter, () => {
			stillTrying = true;
			changed([]);
		});
		giveUp.start(timeouts.signallingGiveUpAfter, () =>
			couldNotConnect("server"),
		);
	}
	signalling.reach();

	return {
		get status() {
			return status;
		},
		get stillTrying() {
			return stillTrying;
		},
		get unreached() {
			return unreached;
		},
		get endReason() {
			return endReason;
		},
		get view() {
			return view;
		},
		get sequence() {
			return sequence;
		},
		get game() {
			return game;
		},
		get rematch() {
			return rematch.status;
		},
		get pending() {
			return pending;
		},
		get rejected() {
			return rejected;
		},
		move: (intent) => {
			if (status !== "playing" || pending || !line?.seated) return;
			pending = intent;
			pendingId += 1;
			rejected = null;
			send({ type: "intent", id: pendingId, intent });
			changed([]);
		},
		wake: () => {
			if (stopped || status === "versionsDiffer") return;
			if (line?.seated) {
				// The connection may have died while the page was put away: a Host
				// that is still there answers with a snapshot.
				send({ type: "hello", version, token });
				wakeAnswer.start(timeouts.wakeAnswerWithin, () => {
					hangUp(line);
					lost(true);
				});
				return;
			}
			if (rejoinGiveUp.running) {
				rejoinGiveUp.stop();
				startRejoining();
			}
			if (redial.running) dial();
			else signalling.reach();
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
			if (line?.seated) {
				send({ type: "leave" });
				keep.forget();
			}
			if (!stopped) stop();
		},
	};
};

export { createGuestSession };
export type { GuestSession, GuestSessionOptions, GuestStatus };
