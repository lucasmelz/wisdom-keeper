import type { IllegalMoveReason, PlayerView } from "../../engine";
import {
	type GuestMessage,
	type HostMessage,
	type Intent,
	type SeenEvent,
	protocolVersion,
} from "./protocol";
import { type RematchControls, createRematch } from "./rematch";
import type { GuestTransport } from "./transport";

// The Guest's side of a Room. It never holds the game: it shows the last
// snapshot the Host sent and asks the Host to make its moves, never guessing
// their outcome.

/**
 * - `joining`: reaching the Host, until the first snapshot arrives.
 * - `playing`: the game is on.
 * - `roomFull`: the Room already has its Guest.
 * - `versionsDiffer`: the Host speaks another protocol version.
 */
type GuestStatus = "joining" | "playing" | "roomFull" | "versionsDiffer";

type GuestSessionOptions = {
	transport: GuestTransport;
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
} & RematchControls;

const createGuestSession = ({
	transport,
	version = protocolVersion,
}: GuestSessionOptions): GuestSession => {
	let status: GuestStatus = "joining";
	let view: PlayerView | null = null;
	let sequence = 0;
	let game = 0;
	let pending: Intent | null = null;
	/** The id of the pending intent; each intent gets the next one. */
	let pendingId = 0;
	let rejected: IllegalMoveReason | null = null;
	const listeners = new Set<(events: SeenEvent[]) => void>();

	const changed = (events: SeenEvent[]) => {
		for (const listener of listeners) listener(events);
	};

	const rematch = createRematch({
		send: (action) => send({ type: "rematch", action }),
		over: () => view?.result != null,
		// The Host deals the new game; its snapshot follows.
		agreed: () => {},
		changed: () => changed([]),
	});

	const fromHost = (message: HostMessage) => {
		switch (message.type) {
			case "hello":
				if (message.version === version) return;
				status = "versionsDiffer";
				changed([]);
				return;
			case "snapshot":
				if (status === "versionsDiffer") return;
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
				status = "roomFull";
				changed([]);
				return;
			case "rematch":
				rematch.heard(message.action);
				return;
			case "leave":
				rematch.left();
				return;
		}
	};

	/** True once the connection opened: nothing can be sent before. */
	let opened = false;
	const connection = transport.connect({
		open: () => {
			opened = true;
			send({ type: "hello", version });
		},
		// The Host keeps the game, and is trusted with the shape of its messages.
		receive: (data) => fromHost(data as HostMessage),
		// On the ledger, a Host whose connection closed has left the Room, even
		// if its leave never arrived. A Host lost mid-game comes with #40.
		close: () => {
			if (view?.result != null) rematch.left();
		},
		error: () => {},
	});

	const send = (message: GuestMessage) => connection.send(message);

	return {
		get status() {
			return status;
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
			if (status !== "playing" || pending) return;
			pending = intent;
			pendingId += 1;
			rejected = null;
			send({ type: "intent", id: pendingId, intent });
			changed([]);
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
			if (opened) send({ type: "leave" });
			connection.close();
		},
	};
};

export { createGuestSession };
export type { GuestSession, GuestSessionOptions, GuestStatus };
