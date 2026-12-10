import {
	type CardId,
	cards,
	combinationsOf,
	getCard,
	membersOf,
} from "../cards";
import { movesFrom, otherSeat } from "./game";
import { type RngState, nextRandom, seedRng } from "./random";
import {
	type Difficulty,
	type RulesConfig,
	combinationPoints,
	completeSchoolPoints,
} from "./rules";
import type { Move, PlayerView, Seat } from "./types";

// The Computer: a heuristic that scores every legal option and picks the
// best. An option's value is the points it scores now plus the potential of
// the Cards held towards future Combinations and Complete Schools. Search
// can be added later behind the same signature.

/** Where a Card is, as far as the Computer can tell. */
type Place =
	/** In its own Area. */
	| "area"
	/** In its own Hand. */
	| "hand"
	/** Face up in the Agora. */
	| "agora"
	/** In the Deck or the opponent's Hand: it can't tell which. */
	| "unseen"
	/** In the opponent's Area or discarded: out of its reach for good. */
	| "gone";

// Rough odds used by the potential. They describe the game, not a
// difficulty, so they live here rather than in the rules config.

/** The best chance a held Card is ever played: a full Hand may force discards. */
const HELD_ODDS = 0.8;
/**
 * The chance an Agora Card is still there when the Computer next draws, while
 * it has a draw left for each Agora Card.
 */
const AGORA_ODDS = 0.5;
/** The chance an unseen Card, once drawn, gets played. */
const UNSEEN_ODDS = 0.5;

/** What the Computer knows of a position after one of its options. */
type Position = {
	places: Map<CardId, Place>;
	handSize: number;
	/** Play steps it has left, this turn's included if it hasn't played yet. */
	plays: number;
	/** Draws it has left after this turn's. */
	draws: number;
	/** Cards face up in the Agora. */
	agoraCards: number;
	deckSize: number;
	unseen: number;
};

/** Two Cards that score together, and their points. */
type Pair = { cards: [CardId, CardId]; points: number };

/** Every Combination in the game as a Pair, listed once from its Philosopher. */
const allPairs = (rules: RulesConfig): Pair[] =>
	cards
		.filter((card) => card.kind === "philosopher")
		.flatMap((card) =>
			combinationsOf(card.id).map((combination) => ({
				cards: [
					combination.philosopher,
					combination.kind === "school" ? combination.school : combination.idea,
				],
				points: combinationPoints(combination, { getCard }, rules),
			})),
		);

/** What the Computer scores positions with: the rules and its difficulty. */
type Scoring = {
	pairs: Pair[];
	/** Each School with its Philosophers, and its Complete School bonus. */
	schools: { cards: CardId[]; points: number }[];
	/** The difficulty's weight on Schools started but not yet complete. */
	completeSchool: number;
};

const scoringFor = (rules: RulesConfig, difficulty: Difficulty): Scoring => ({
	pairs: allPairs(rules),
	schools: cards
		.filter((card) => card.kind === "school")
		.map((school) => {
			const members = membersOf(school.id);
			return {
				cards: [school.id, ...members],
				points: completeSchoolPoints(members.length, rules),
			};
		}),
	completeSchool: rules.computer[difficulty].completeSchool,
});

const placeOf = (position: Position, id: CardId): Place =>
	position.places.get(id) ?? "gone";

const isMine = (place: Place) => place === "area" || place === "hand";

/** The chance a Card in this place ends up in the Area. */
const chance = (place: Place, position: Position): number => {
	switch (place) {
		case "area":
			return 1;
		case "hand":
			return position.plays > 0
				? HELD_ODDS *
						Math.min(1, position.plays / Math.max(1, position.handSize))
				: 0;
		case "agora":
			// It can take at most one Agora Card per draw it has left.
			return position.agoraCards > 0
				? HELD_ODDS * Math.min(AGORA_ODDS, position.draws / position.agoraCards)
				: 0;
		case "unseen":
			return position.unseen > 0
				? (Math.min(position.draws, position.deckSize) / position.unseen) *
						UNSEEN_ODDS
				: 0;
		case "gone":
			return 0;
	}
};

/**
 * What a position is worth: the points scored in the Area plus the expected
 * points of every Combination with at least one half the Computer holds.
 * Complete Schools count in full; a School it has started counts its expected
 * bonus, by the difficulty's Complete School weight.
 */
const worth = (position: Position, scoring: Scoring): number => {
	const chanceOf = (id: CardId) => chance(placeOf(position, id), position);
	let total = 0;
	for (const { cards: pair, points } of scoring.pairs) {
		if (!pair.some((id) => isMine(placeOf(position, id)))) continue;
		total += points * chanceOf(pair[0]) * chanceOf(pair[1]);
	}
	for (const school of scoring.schools) {
		const places = school.cards.map((id) => placeOf(position, id));
		if (!places.some(isMine)) continue;
		const odds = school.cards.reduce(
			(product, id) => product * chanceOf(id),
			1,
		);
		const complete = places.every((place) => place === "area");
		total += school.points * odds * (complete ? 1 : scoring.completeSchool);
	}
	return total;
};

/** Where every Card is, as seen from this view. */
const placesIn = (view: PlayerView): Map<CardId, Place> => {
	const places = new Map<CardId, Place>(
		cards.map((card) => [card.id, "unseen"]),
	);
	for (const id of view.areas[otherSeat(view.seat)]) places.set(id, "gone");
	for (const id of view.discards) places.set(id, "gone");
	for (const id of view.agora) if (id !== null) places.set(id, "agora");
	for (const id of view.hand) places.set(id, "hand");
	for (const id of view.areas[view.seat]) places.set(id, "area");
	return places;
};

/** A legal option and what it's worth over a neutral one. */
type Option = { move: Move; gain: number };

/** What every option of one decision is weighed against. */
type Decision = {
	view: PlayerView;
	scoring: Scoring;
	places: Map<CardId, Place>;
	moves: Move[];
	/** Cards still to be drawn from the Deck and the Agora. */
	drawsLeft: number;
	unseen: number;
	agoraCards: number;
};

/** The position after an option: one Card moved, and the turn moved on. */
const positionAfter = (
	{ view, places }: Decision,
	after: {
		moved?: [CardId, Place];
		handSize: number;
		/** Cards still to be drawn once this turn's draw is done. */
		drawsLeft: number;
		playsThisTurn: number;
		deckSize: number;
		unseen: number;
		agoraCards: number;
	},
): Position => {
	const next = new Map(places);
	if (after.moved) next.set(...after.moved);
	// The opponent draws next, so it takes the odd draw; a side going second
	// may still get one last turn with nothing to draw.
	const turns =
		view.seat === view.firstSeat
			? Math.floor(after.drawsLeft / 2)
			: Math.ceil(after.drawsLeft / 2);
	return {
		places: next,
		handSize: after.handSize,
		plays: turns + after.playsThisTurn,
		draws: Math.floor(after.drawsLeft / 2),
		agoraCards: after.agoraCards,
		deckSize: after.deckSize,
		unseen: after.unseen,
	};
};

/**
 * The points this Card would score the opponent with the Cards in their
 * Area, a School it would complete included.
 */
const pointsFor = ({ view, scoring }: Decision, card: CardId): number => {
	const theirs = view.areas[otherSeat(view.seat)];
	const pairs = scoring.pairs.reduce(
		(sum, { cards: [a, b], points }) =>
			(a === card && theirs.includes(b)) || (b === card && theirs.includes(a))
				? sum + points
				: sum,
		0,
	);
	const schools = scoring.schools.reduce(
		(sum, school) =>
			school.cards.includes(card) &&
			school.cards.every((id) => id === card || theirs.includes(id))
				? sum + school.points
				: sum,
		0,
	);
	return pairs + schools;
};

/**
 * The Draw options. The Deck is worth the average over every Card it might
 * be. Taking an Agora Card is also worth, by the difficulty's denial weight,
 * what it would score the opponent over an ordinary draw, as long as they
 * have a draw left to take it with.
 */
const drawOptions = (decision: Decision, denialWeight: number): Option[] => {
	const { view, places, scoring, moves } = decision;
	const hand = view.hand.length;
	// After any draw: one Card more, one draw fewer, and this turn's play
	// still to come (none after the compensation draw, which isn't a turn).
	const after = {
		handSize: hand + 1,
		drawsLeft: decision.drawsLeft - 1,
		playsThisTurn: view.compensationDraw ? 0 : 1,
		deckSize: Math.max(0, view.deckSize - 1),
		unseen: view.deckSize > 0 ? decision.unseen - 1 : decision.unseen,
		// The Deck refills an Agora slot while it has a Card.
		agoraCards:
			view.deckSize > 0 ? decision.agoraCards : decision.agoraCards - 1,
	};
	const worthWith = (card: CardId) =>
		worth(
			positionAfter(decision, { ...after, moved: [card, "hand"] }),
			scoring,
		);
	const base = worth(
		positionAfter(decision, { ...after, handSize: hand }),
		scoring,
	);

	const canDrawDeck = moves.some((move) => move.kind === "drawDeck");
	const unseen = [...places].flatMap(([card, place]) =>
		place === "unseen" ? [card] : [],
	);
	const fromDeck = canDrawDeck
		? unseen.reduce((sum, card) => sum + worthWith(card), 0) /
				Math.max(1, unseen.length) -
			base
		: 0;
	const opponentDrawsNext = after.drawsLeft > 0;

	return moves.map((move) => {
		if (move.kind !== "drawAgora") return { move, gain: fromDeck };
		const card = view.agora[move.slot];
		if (card === null || card === undefined)
			throw new Error(`Agora slot ${move.slot} is empty`);
		const denial = opponentDrawsNext
			? Math.max(
					0,
					HELD_ODDS * pointsFor(decision, card) - Math.max(0, fromDeck),
				)
			: 0;
		return { move, gain: worthWith(card) - base + denialWeight * denial };
	});
};

/** The Play or Discard options: this turn's draw is behind it. */
const playOrDiscardOptions = (decision: Decision): Option[] => {
	const { view, scoring, moves } = decision;
	const hand = view.hand.length;
	const after = {
		drawsLeft: decision.drawsLeft,
		playsThisTurn: 0,
		deckSize: view.deckSize,
		unseen: decision.unseen,
		agoraCards: decision.agoraCards,
	};
	const base = worth(
		positionAfter(decision, { ...after, handSize: hand }),
		scoring,
	);
	return moves.map((move) => {
		if (move.kind !== "play" && move.kind !== "discard")
			return { move, gain: 0 };
		const to: Place = move.kind === "play" ? "area" : "gone";
		const position = positionAfter(decision, {
			...after,
			handSize: hand - 1,
			moved: [move.card, to],
		});
		return { move, gain: worth(position, scoring) - base };
	});
};

/** Every legal option with what it's worth over a neutral option. */
const evaluate = (view: PlayerView, difficulty: Difficulty): Option[] => {
	const places = placesIn(view);
	const agoraCards = view.agora.filter((card) => card !== null).length;
	const decision: Decision = {
		view,
		scoring: scoringFor(view.rules, difficulty),
		places,
		moves: movesFrom({ ...view, seat: view.toAct }),
		drawsLeft: view.deckSize + agoraCards,
		unseen: [...places.values()].filter((place) => place === "unseen").length,
		agoraCards,
	};
	return view.step === "draw"
		? drawOptions(decision, view.rules.computer[difficulty].denial)
		: playOrDiscardOptions(decision);
};

/**
 * The generator for the Computer in one seat, derived from the game's seed,
 * so a game against the Computer replays exactly from that seed. Each seat
 * gets its own, apart from the game's.
 */
const computerRng = (seed: number, seat: Seat): RngState =>
	seedRng((seedRng(seed) ^ (seat === 0 ? 0x5eed0001 : 0x5eed0002)) >>> 0);

/**
 * The Computer's move for the side whose view this is, and its generator
 * after it. It sees only the player view, so it never knows more than a
 * human in its seat. The difficulty's noise and weights come from the rules
 * config in the view.
 */
const chooseComputerMove = (
	view: PlayerView,
	difficulty: Difficulty,
	rng: RngState,
): { move: Move; rng: RngState } => {
	if (view.step === "over" || view.toAct !== view.seat)
		throw new Error("The Computer can only move on its own turn");
	const { noise } = view.rules.computer[difficulty];
	if (!(noise >= 0 && noise <= 1))
		throw new RangeError(
			`The ${difficulty} Computer's noise must be from 0 to 1, not ${noise}`,
		);
	let state = rng;
	let best: { move: Move; value: number } | null = null;
	for (const { move, gain } of evaluate(view, difficulty)) {
		// Noise scales each gain by a factor from 1 - noise to 1 + noise. With
		// noise at most 1 it never turns a gain into a loss, so an option worth
		// nothing never beats one worth something.
		const [r, next] = nextRandom(state);
		state = next;
		const value = gain * (1 + noise * (2 * r - 1));
		if (best === null || value > best.value) best = { move, value };
	}
	if (best === null) throw new Error("The Computer has no legal move");
	return { move: best.move, rng: state };
};

export { chooseComputerMove, computerRng };
