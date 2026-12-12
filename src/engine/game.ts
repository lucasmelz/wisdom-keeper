import { type CardId, cards, combinationsOf, getCard } from "../cards";
import { nextRandom, seedRng, shuffle } from "./random";
import { type RulesConfig, combinationPoints, isFounder } from "./rules";
import { gameResult } from "./scoring";
import type {
	GameEvent,
	GameState,
	Move,
	PlayerView,
	ScoredCombination,
	Seat,
	Setup,
	SideState,
	Step,
} from "./types";

// The Versus rules engine: pure TypeScript with no React or Three.js. State
// goes in, a new state comes out; the input is never changed.

const otherSeat = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

const emptySide = (): SideState => ({
	hand: [],
	area: [],
	combinations: [],
	turns: 0,
});

/** Throws unless every Card in a stacked Deck is known and appears once. */
const checkStackedDeck = (deck: CardId[]) => {
	const seen = new Set<CardId>();
	for (const id of deck) {
		if (!getCard(id)) throw new Error(`Stacked Deck: unknown Card "${id}"`);
		if (seen.has(id)) throw new Error(`Stacked Deck: Card "${id}" twice`);
		seen.add(id);
	}
};

/** A new game, dealt from the seed (or from a stacked setup). */
const createGame = (
	seed: number,
	rules: RulesConfig,
	setup: Setup = {},
): GameState => {
	let rng = seedRng(seed);
	let deck: CardId[];
	if (setup.deck) {
		checkStackedDeck(setup.deck);
		deck = [...setup.deck];
	} else {
		[deck, rng] = shuffle(
			cards.map((card) => card.id),
			rng,
		);
	}
	let firstSeat: Seat;
	if (setup.firstSeat !== undefined) {
		firstSeat = setup.firstSeat;
	} else {
		const [coin, next] = nextRandom(rng);
		rng = next;
		firstSeat = coin < 0.5 ? 0 : 1;
	}

	const compensationKind = rules.secondPlayerCompensation.kind;
	const sides: [SideState, SideState] = [emptySide(), emptySide()];
	for (const seat of [0, 1] as const) {
		const extra =
			seat !== firstSeat && compensationKind === "extraCard" ? 1 : 0;
		sides[seat].hand = deck.splice(0, rules.startingHand + extra);
	}
	const agora = deck.splice(0, rules.agoraSize);
	// The compensation draw needs a Card in the Agora; with none, it's skipped.
	const compensationDraw =
		compensationKind === "agoraFirstDraw" && agora.length > 0;

	const state: GameState = {
		// A copy, so changing the config passed in never changes this game.
		rules: structuredClone(rules),
		rng,
		deck,
		agora,
		discards: [],
		sides,
		firstSeat,
		toAct: compensationDraw ? otherSeat(firstSeat) : firstSeat,
		step: "draw",
		turn: 1,
		compensationDraw,
		result: null,
	};
	state.step = firstStep(state);
	return state;
};

/** The moves the side to act may make; none once the game is over. */
const legalMoves = (state: GameState): Move[] =>
	movesFrom({
		seat: state.toAct,
		step: state.step,
		hand: state.sides[state.toAct].hand,
		agora: state.agora,
		deckSize: state.deck.length,
		compensationDraw: state.compensationDraw,
	});

/**
 * The moves a side may make, from what that side can see: enough for the
 * full state and for a player view alike.
 */
const movesFrom = ({
	seat,
	step,
	hand,
	agora,
	deckSize,
	compensationDraw,
}: { seat: Seat } & Pick<
	PlayerView,
	"step" | "hand" | "agora" | "deckSize" | "compensationDraw"
>): Move[] => {
	switch (step) {
		case "draw": {
			const fromAgora: Move[] = agora.flatMap((card, slot) =>
				card === null ? [] : [{ seat, kind: "drawAgora", slot } as const],
			);
			if (compensationDraw || deckSize === 0) return fromAgora;
			return [{ seat, kind: "drawDeck" }, ...fromAgora];
		}
		case "play":
			return [
				...hand.map((card): Move => ({ seat, kind: "play", card })),
				{ seat, kind: "playNothing" },
			];
		case "discard":
			return hand.map((card): Move => ({ seat, kind: "discard", card }));
		case "over":
			return [];
	}
};

/** Why a move was rejected. */
type IllegalMoveReason =
	| "game-over"
	| "not-your-turn"
	| "wrong-step"
	| "deck-empty"
	| "empty-slot"
	| "card-not-in-hand";

/** Thrown by `applyMove` for a move the rules don't allow. */
class IllegalMoveError extends Error {
	readonly reason: IllegalMoveReason;
	readonly move: Move;
	constructor(reason: IllegalMoveReason, move: Move) {
		super(`Illegal move (${reason}): ${JSON.stringify(move)}`);
		this.name = "IllegalMoveError";
		this.reason = reason;
		this.move = move;
	}
}

const expectedStep: Record<Move["kind"], Step> = {
	drawDeck: "draw",
	drawAgora: "draw",
	play: "play",
	playNothing: "play",
	discard: "discard",
};

/**
 * Applies one move, returning the new state and what happened. Throws an
 * `IllegalMoveError` for a move the side to act may not make.
 */
const applyMove = (
	state: GameState,
	move: Move,
): { state: GameState; events: GameEvent[] } => {
	if (state.step === "over") throw new IllegalMoveError("game-over", move);
	if (move.seat !== state.toAct)
		throw new IllegalMoveError("not-your-turn", move);
	if (expectedStep[move.kind] !== state.step)
		throw new IllegalMoveError("wrong-step", move);

	const next: GameState = structuredClone(state);
	const side = next.sides[move.seat];
	const events: GameEvent[] = [];

	switch (move.kind) {
		case "drawDeck": {
			if (next.compensationDraw) throw new IllegalMoveError("wrong-step", move);
			const card = next.deck.shift();
			if (card === undefined) throw new IllegalMoveError("deck-empty", move);
			side.hand.push(card);
			events.push({
				kind: "draw",
				seat: move.seat,
				card,
				from: { kind: "deck" },
				refill: null,
			});
			next.step = "play";
			return done(next, events);
		}
		case "drawAgora": {
			const card = next.agora[move.slot];
			if (card === undefined || card === null)
				throw new IllegalMoveError("empty-slot", move);
			const refill = next.deck.shift() ?? null;
			next.agora[move.slot] = refill;
			side.hand.push(card);
			events.push({
				kind: "draw",
				seat: move.seat,
				card,
				from: { kind: "agora", slot: move.slot },
				refill,
			});
			if (next.compensationDraw) {
				// The second side's compensation draw isn't a turn: the first
				// side now starts the first turn.
				next.compensationDraw = false;
				next.toAct = next.firstSeat;
				next.step = firstStep(next);
				events.push({
					kind: "turnChange",
					seat: next.toAct,
					turn: next.turn,
					step: next.step,
				});
				return done(next, events);
			}
			next.step = "play";
			return done(next, events);
		}
		case "play": {
			const index = side.hand.indexOf(move.card);
			if (index === -1) throw new IllegalMoveError("card-not-in-hand", move);
			side.hand.splice(index, 1);
			side.area.push(move.card);
			events.push({ kind: "play", seat: move.seat, card: move.card });
			for (const scored of newCombinations(next, side.area, move.card)) {
				side.combinations.push(scored);
				events.push({ kind: "combination", seat: move.seat, scored });
			}
			break;
		}
		case "playNothing":
			events.push({ kind: "playNothing", seat: move.seat });
			break;
		case "discard": {
			const index = side.hand.indexOf(move.card);
			if (index === -1) throw new IllegalMoveError("card-not-in-hand", move);
			side.hand.splice(index, 1);
			next.discards.push(move.card);
			events.push({ kind: "discard", seat: move.seat, card: move.card });
			break;
		}
	}
	if (side.hand.length > next.rules.handLimit) {
		next.step = "discard";
	} else {
		endTurn(next, events);
	}
	return done(next, events);
};

/**
 * The result of a move. The events are copied so that changing them never
 * changes the state they describe.
 */
const done = (state: GameState, events: GameEvent[]) => ({
	state,
	events: structuredClone(events),
});

/**
 * The Combinations a Card forms with the Cards already in an Area, and their
 * points. Every Combination scores on its own, so an Idea scores with each of
 * its Philosophers.
 */
const combinationsWith = (
	area: readonly CardId[],
	played: CardId,
	rules: RulesConfig,
): Omit<ScoredCombination, "turn">[] =>
	combinationsOf(played)
		.filter((combination) => {
			const partner =
				combination.philosopher === played
					? combination.kind === "school"
						? combination.school
						: combination.idea
					: combination.philosopher;
			return area.includes(partner);
		})
		.map((combination) => ({
			combination,
			points: combinationPoints(combination, { getCard }, rules),
			founder:
				combination.kind === "school" &&
				isFounder(combination.school, combination.philosopher, { getCard }),
		}));

/** The Combinations the Card just played into an Area forms, on this turn. */
const newCombinations = (
	state: GameState,
	area: CardId[],
	played: CardId,
): ScoredCombination[] =>
	combinationsWith(
		area.filter((id) => id !== played),
		played,
		state.rules,
	).map((scored) => ({ ...scored, turn: state.turn }));

/**
 * The points a Card from the Hand would score now if this side played it,
 * exactly as `applyMove` would award them. 0 for a Card that forms no
 * Combination.
 */
const pointsIfPlayed = (view: PlayerView, card: CardId): number =>
	combinationsWith(view.areas[view.seat], card, view.rules).reduce(
		(sum, { points }) => sum + points,
		0,
	);

/** True while the Deck or the Agora still holds a Card. */
const canDraw = (state: GameState) =>
	state.deck.length > 0 || state.agora.some((card) => card !== null);

/** A turn starts on Draw, or on Play when there is nothing left to draw. */
const firstStep = (state: GameState): Step =>
	canDraw(state) ? "draw" : "play";

/**
 * Finishes the side to act's turn. The game ends once nothing can be drawn
 * and both sides have taken the same number of turns; otherwise the other
 * side starts on Draw, or on Play when there is nothing left to draw.
 */
const endTurn = (state: GameState, events: GameEvent[]) => {
	state.sides[state.toAct].turns += 1;
	const [first, second] = state.sides;
	if (!canDraw(state) && first.turns === second.turns) {
		state.step = "over";
		state.result = gameResult(state.sides, state.firstSeat, state.rules);
		events.push({ kind: "gameOver", result: state.result });
		return;
	}
	state.toAct = otherSeat(state.toAct);
	state.turn += 1;
	state.step = firstStep(state);
	events.push({
		kind: "turnChange",
		seat: state.toAct,
		turn: state.turn,
		step: state.step,
	});
};

export {
	IllegalMoveError,
	applyMove,
	createGame,
	legalMoves,
	movesFrom,
	otherSeat,
	pointsIfPlayed,
};
export type { IllegalMoveReason };
