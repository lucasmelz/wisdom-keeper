import type {
	GameEvent,
	IllegalMoveReason,
	Move,
	PlayerView,
	Seat,
	SeenEvent,
} from "../../engine";

// The messages a Room's Host and Guest exchange. The Host keeps the game; the
// Guest sends what it would like to do and gets back what it may see.

/**
 * Bump this whenever a message changes shape. Both sides say theirs in their
 * hello; when they differ, the game doesn't start.
 */
const protocolVersion = 2;

/** The Host always sits in Seat 0 and the Guest in Seat 1. */
const hostSeat: Seat = 0;
const guestSeat: Seat = 1;

/** A move without its Seat: the Host knows whose it is from who sent it. */
type Intent = Move extends infer M
	? M extends Move
		? Omit<M, "seat">
		: never
	: never;

/** What a player does about a rematch on the ledger. */
type RematchAction = "offer" | "accept" | "decline" | "cancel";

/** Every message starts by saying which protocol it speaks. */
type Hello = { type: "hello"; version: number };

/**
 * Either side may send these. A rematch is offered, accepted, declined or
 * cancelled on the ledger; leaving says this side is gone from the Room.
 * Ending the game is handled with the reconnect states (#40).
 */
type SharedMessage =
	| { type: "rematch"; action: RematchAction }
	| { type: "endGame" }
	| { type: "leave" };

/** From the Host to a visitor. */
type HostMessage =
	| Hello
	/**
	 * After every change: the Guest's whole player view, what changed it
	 * (empty for the start of a game) and a number that counts up by one.
	 * `answers` is the id of the Guest's intent that made the change, if it was
	 * one. `game` counts the Room's games from 1: a rematch deals the next.
	 */
	| {
			type: "snapshot";
			sequence: number;
			game: number;
			view: PlayerView;
			events: SeenEvent[];
			answers: number | null;
	  }
	/** The Guest's intent with this id wasn't legal; nothing changed. */
	| { type: "rejected"; answers: number; reason: IllegalMoveReason }
	/** The Room already has its Guest. The connection closes next. */
	| { type: "roomFull" }
	| SharedMessage;

/** From the Guest to the Host. */
type GuestMessage =
	| Hello
	/** A move the Guest would like to make, with an id the answer repeats. */
	| { type: "intent"; id: number; intent: Intent }
	| SharedMessage;

const isRecord = (data: unknown): data is Record<string, unknown> =>
	typeof data === "object" && data !== null;

/** An intent read from the wire, or `null` if it isn't one. */
const readIntent = (data: unknown): Intent | null => {
	if (!isRecord(data)) return null;
	switch (data.kind) {
		case "drawDeck":
		case "playNothing":
			return { kind: data.kind };
		case "drawAgora":
			return Number.isInteger(data.slot)
				? { kind: "drawAgora", slot: data.slot as number }
				: null;
		case "play":
		case "discard":
			return typeof data.card === "string"
				? { kind: data.kind, card: data.card }
				: null;
		default:
			return null;
	}
};

/** Every rematch action, kept in step with the type by the compiler. */
const rematchActions: Record<RematchAction, true> = {
	offer: true,
	accept: true,
	decline: true,
	cancel: true,
};
const isRematchAction = (value: unknown): value is RematchAction =>
	typeof value === "string" && Object.hasOwn(rematchActions, value);

/**
 * A message from a visitor, or `null` if it isn't one. Anyone with the link
 * can send anything, so the Host reads every message through this, and keeps
 * only the fields it knows.
 */
const readGuestMessage = (data: unknown): GuestMessage | null => {
	if (!isRecord(data)) return null;
	switch (data.type) {
		case "hello":
			// A hello without a number is from a version that can't match.
			return {
				type: "hello",
				version: typeof data.version === "number" ? data.version : Number.NaN,
			};
		case "intent": {
			const intent = readIntent(data.intent);
			return intent && Number.isInteger(data.id)
				? { type: "intent", id: data.id as number, intent }
				: null;
		}
		case "rematch":
			return isRematchAction(data.action)
				? { type: "rematch", action: data.action }
				: null;
		case "endGame":
		case "leave":
			return { type: data.type };
		default:
			return null;
	}
};

/**
 * Events as one side may see them: every opponent's draw from the Deck loses
 * its Card. Everything else in an event is face up on the table.
 */
const seenBy = (events: GameEvent[], seat: Seat): SeenEvent[] =>
	events.map((event) =>
		event.kind === "draw" && event.seat !== seat && event.from.kind === "deck"
			? { ...event, card: null, from: { kind: "deck" }, refill: null }
			: event,
	);

export { guestSeat, hostSeat, protocolVersion, readGuestMessage, seenBy };
export type { GuestMessage, HostMessage, Intent, RematchAction, SeenEvent };
