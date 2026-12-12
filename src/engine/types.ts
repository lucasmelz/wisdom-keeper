import type { CardId, Combination } from "../cards";
import type { RngState } from "./random";
import type { RulesConfig } from "./rules";

// The shapes of a Versus game. Every one is plain, serializable data, so a
// game survives a JSON round trip and replays exactly from its seed.

/** One of the two sides. Which one goes first is chosen at random. */
type Seat = 0 | 1;

/**
 * The step the side to act is on: Draw, then Play, then Discard while their
 * Hand is over the limit. `"over"` once the game has ended.
 */
type Step = "draw" | "play" | "discard" | "over";

/** A move by one side. */
type Move =
	| { seat: Seat; kind: "drawDeck" }
	/** Take the Agora Card in slot `slot`, counted from 0. */
	| { seat: Seat; kind: "drawAgora"; slot: number }
	| { seat: Seat; kind: "play"; card: CardId }
	| { seat: Seat; kind: "playNothing" }
	| { seat: Seat; kind: "discard"; card: CardId };

/** A Combination formed in an Area, with the points it scored. */
type ScoredCombination = {
	combination: Combination;
	points: number;
	/** True for a Philosopher with the School they founded. */
	founder: boolean;
	/** The turn it formed on, counted from 1 across both sides. */
	turn: number;
};

/** A School completed in one Area, and its bonus. */
type CompleteSchool = { school: CardId; points: number };

/** How one side did at the end of the game. */
type SideResult = {
	combinations: ScoredCombination[];
	combinationPoints: number;
	completeSchools: CompleteSchool[];
	/** Points from the second-player compensation, if any. */
	compensationPoints: number;
	total: number;
};

type GameResult = {
	/** Indexed by Seat. */
	sides: [SideResult, SideResult];
	/** `null` for a draw. */
	winner: Seat | null;
	/**
	 * What settled it: the higher score, the tiebreak on Combinations made, or
	 * neither (a draw).
	 */
	decidedBy: "score" | "combinations" | "draw";
};

type SideState = {
	hand: CardId[];
	area: CardId[];
	combinations: ScoredCombination[];
	/** Turns this side has finished. */
	turns: number;
};

/** The full state of a game. Only the engine and the Host see all of it. */
type GameState = {
	rules: RulesConfig;
	/** The random number generator, advanced inside the state. */
	rng: RngState;
	/** The face-down Deck, top Card first. */
	deck: CardId[];
	/** The Agora's slots; a slot is `null` once it can't be refilled. */
	agora: (CardId | null)[];
	/** Cards discarded for good, oldest first. */
	discards: CardId[];
	/** Indexed by Seat. */
	sides: [SideState, SideState];
	firstSeat: Seat;
	toAct: Seat;
	step: Step;
	/** The current turn, counted from 1 across both sides. */
	turn: number;
	/**
	 * True while the second side takes its compensation draw from the Agora,
	 * before the first turn.
	 */
	compensationDraw: boolean;
	/** Set once the game is over. */
	result: GameResult | null;
};

/**
 * What happened during a move, for the table to animate and announce. Events
 * carry full information (a Card drawn from the Deck included): whoever
 * forwards them to one side must hide what that side may not know.
 */
type GameEvent =
	| {
			kind: "draw";
			seat: Seat;
			card: CardId;
			from: { kind: "deck" } | { kind: "agora"; slot: number };
			/** The Card that refilled the Agora slot, if the Deck had one. */
			refill: CardId | null;
	  }
	| { kind: "play"; seat: Seat; card: CardId }
	| { kind: "playNothing"; seat: Seat }
	| { kind: "combination"; seat: Seat; scored: ScoredCombination }
	| { kind: "discard"; seat: Seat; card: CardId }
	| { kind: "turnChange"; seat: Seat; turn: number; step: Step }
	| { kind: "gameOver"; result: GameResult };

/**
 * A game event as one side may see it: an opponent's draw from the Deck
 * doesn't say which Card it was, nor the Card that refilled the Agora.
 */
type SeenEvent =
	| GameEvent
	| {
			kind: "draw";
			seat: Seat;
			card: null;
			from: { kind: "deck" };
			refill: null;
	  };

/** What one side may know: never the other Hand or the Deck order. */
type PlayerView = {
	seat: Seat;
	rules: RulesConfig;
	hand: CardId[];
	opponentHandSize: number;
	/** Indexed by Seat. */
	areas: [CardId[], CardId[]];
	/** Indexed by Seat. */
	combinations: [ScoredCombination[], ScoredCombination[]];
	/** Combination points so far, indexed by Seat. */
	scores: [number, number];
	agora: (CardId | null)[];
	deckSize: number;
	discards: CardId[];
	firstSeat: Seat;
	toAct: Seat;
	step: Step;
	turn: number;
	compensationDraw: boolean;
	result: GameResult | null;
};

/**
 * A stacked setup for scripted games: Cards dealt in this order instead of a
 * shuffle (each Hand in Seat order, then the Agora, then the Deck), and
 * optionally a fixed first player.
 */
type Setup = { deck?: CardId[]; firstSeat?: Seat };

export type {
	CompleteSchool,
	GameEvent,
	GameResult,
	GameState,
	Move,
	PlayerView,
	SeenEvent,
	ScoredCombination,
	Seat,
	Setup,
	SideResult,
	SideState,
	Step,
};
