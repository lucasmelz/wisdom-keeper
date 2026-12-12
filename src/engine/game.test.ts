import { beforeEach, describe, expect, it } from "vitest";
import { cards } from "../cards";
import {
	type GameEvent,
	type GameState,
	IllegalMoveError,
	type IllegalMoveReason,
	type Move,
	type RulesConfig,
	applyMove,
	createGame,
	defaultRules,
	legalMoves,
	playerView,
	pointsIfPlayed,
} from "./index";
import { run, stacked } from "./scripted";

describe("setup", () => {
	it("deals a Hand of 5 to each side and 3 Cards to the Agora, leaving 36 in the Deck", () => {
		const state = createGame(42, defaultRules);
		for (const seat of [0, 1] as const) {
			const view = playerView(state, seat);
			expect(view.hand).toHaveLength(5);
			expect(view.opponentHandSize).toBe(5);
			expect(view.agora).toHaveLength(3);
			expect(view.deckSize).toBe(36);
			expect(view.areas).toEqual([[], []]);
			expect(view.scores).toEqual([0, 0]);
		}
	});

	it("uses every Card exactly once", () => {
		const state = createGame(42, defaultRules);
		const [a, b] = [playerView(state, 0), playerView(state, 1)];
		const seen = [...a.hand, ...b.hand, ...a.agora];
		expect(new Set(seen).size).toBe(13);
		expect(seen.every((id) => cards.some((card) => card.id === id))).toBe(true);
	});

	it("starts on the first player's Draw step", () => {
		const view = playerView(createGame(42, defaultRules), 0);
		expect([0, 1]).toContain(view.toAct);
		expect(view.step).toBe("draw");
	});
});

// Hands with no Combinations between them, to keep scripted games quiet.
const quietHands: [string[], string[]] = [
	["thales", "pythagoras", "heraclitus", "parmenides", "leucippus"],
	["anaximander", "philolaus", "cratylus", "zeno", "democritus"],
];

describe("Draw step", () => {
	const state = createGame(
		1,
		defaultRules,
		stacked({
			hands: quietHands,
			agora: ["socrates", "plato", "aristotle"],
			deck: ["strato", "xenocrates"],
		}),
	);

	it("offers the Deck and every Agora Card", () => {
		expect(legalMoves(state)).toEqual([
			{ seat: 0, kind: "drawDeck" },
			{ seat: 0, kind: "drawAgora", slot: 0 },
			{ seat: 0, kind: "drawAgora", slot: 1 },
			{ seat: 0, kind: "drawAgora", slot: 2 },
		]);
	});

	it("draws the top Card of the Deck into the Hand", () => {
		const { state: after, events } = applyMove(state, {
			seat: 0,
			kind: "drawDeck",
		});
		const view = playerView(after, 0);
		expect(view.hand).toContain("strato");
		expect(view.deckSize).toBe(1);
		expect(view.step).toBe("play");
		expect(events).toEqual([
			{
				kind: "draw",
				seat: 0,
				card: "strato",
				from: { kind: "deck" },
				refill: null,
			},
		]);
	});

	it("draws an Agora Card and refills its slot from the Deck", () => {
		const { state: after, events } = applyMove(state, {
			seat: 0,
			kind: "drawAgora",
			slot: 1,
		});
		const view = playerView(after, 0);
		expect(view.hand).toContain("plato");
		expect(view.agora).toEqual(["socrates", "strato", "aristotle"]);
		expect(view.deckSize).toBe(1);
		expect(events).toEqual([
			{
				kind: "draw",
				seat: 0,
				card: "plato",
				from: { kind: "agora", slot: 1 },
				refill: "strato",
			},
		]);
	});

	it("leaves the input state untouched", () => {
		const before = JSON.stringify(state);
		applyMove(state, { seat: 0, kind: "drawAgora", slot: 0 });
		expect(JSON.stringify(state)).toBe(before);
	});
});

describe("Play step", () => {
	const drawn = run(
		createGame(
			1,
			defaultRules,
			stacked({
				hands: quietHands,
				agora: ["socrates", "plato", "aristotle"],
				deck: ["strato", "xenocrates", "speusippus"],
			}),
		),
		[{ seat: 0, kind: "drawDeck" }],
	).state;

	it("offers each Hand Card and Play nothing", () => {
		expect(legalMoves(drawn)).toEqual([
			...[...quietHands[0], "strato"].map((card) => ({
				seat: 0,
				kind: "play",
				card,
			})),
			{ seat: 0, kind: "playNothing" },
		]);
	});

	it("moves the played Card from the Hand into the Area and passes the turn", () => {
		const { state, events } = applyMove(drawn, {
			seat: 0,
			kind: "play",
			card: "thales",
		});
		const view = playerView(state, 0);
		expect(view.hand).not.toContain("thales");
		expect(view.areas).toEqual([["thales"], []]);
		expect(view.toAct).toBe(1);
		expect(view.step).toBe("draw");
		expect(view.turn).toBe(2);
		expect(events).toEqual([
			{ kind: "play", seat: 0, card: "thales" },
			{ kind: "turnChange", seat: 1, turn: 2, step: "draw" },
		]);
	});

	it("may play nothing", () => {
		const { state, events } = applyMove(drawn, {
			seat: 0,
			kind: "playNothing",
		});
		const view = playerView(state, 0);
		expect(view.hand).toHaveLength(6);
		expect(view.areas).toEqual([[], []]);
		expect(view.toAct).toBe(1);
		expect(events).toEqual([
			{ kind: "playNothing", seat: 0 },
			{ kind: "turnChange", seat: 1, turn: 2, step: "draw" },
		]);
	});

	it("plays at most one Card per turn", () => {
		const { state } = applyMove(drawn, {
			seat: 0,
			kind: "play",
			card: "thales",
		});
		expect(() =>
			applyMove(state, { seat: 0, kind: "play", card: "pythagoras" }),
		).toThrow(IllegalMoveError);
	});
});

describe("Combinations", () => {
	// Seat 1's Hand holds Philosophers of five different Schools with no Ideas
	// in common, so its Area never scores.
	const otherHand = [
		"anaximenes",
		"cratylus",
		"melissus",
		"strato",
		"anaxagoras",
	];
	const filler = [
		"air",
		"apeiron",
		"numbers",
		"homoeomeria",
		"know-thyself",
		"thales-theorem",
		"golden-mean",
		"four-causes",
		"socratic-method",
		"virtue-is-knowledge",
		"categories-of-being",
	];

	/**
	 * Plays each listed Card from Seat 0's Hand in turn. Both sides draw from
	 * the Deck first, and Seat 1 plays from its quiet Hand.
	 */
	const playInTurn = (plays: string[]) => {
		const hand = [...plays, ...filler].slice(0, 5);
		const deck = filler.filter((card) => !hand.includes(card));
		const state = createGame(
			1,
			defaultRules,
			stacked({
				hands: [hand, otherHand],
				agora: ["zeno", "philolaus", "socrates"],
				deck,
			}),
		);
		return run(
			state,
			plays.flatMap((card, i): Move[] => [
				{ seat: 0, kind: "drawDeck" },
				{ seat: 0, kind: "play", card },
				{ seat: 1, kind: "drawDeck" },
				{ seat: 1, kind: "play", card: otherHand[i] as string },
			]),
		);
	};

	const scored = (events: GameEvent[]) =>
		events.flatMap((event) =>
			event.kind === "combination"
				? [{ seat: event.seat, ...event.scored }]
				: [],
		);

	it("scores 3 for a Philosopher with the School they founded", () => {
		const { state, events } = playInTurn(["platonic-school", "plato"]);
		expect(scored(events)).toEqual([
			{
				seat: 0,
				combination: {
					kind: "school",
					philosopher: "plato",
					school: "platonic-school",
				},
				points: 3,
				founder: true,
				turn: 3,
			},
		]);
		expect(playerView(state, 1).scores).toEqual([3, 0]);
	});

	it("scores 2 for a Philosopher with their School when they didn't found it", () => {
		const { state } = playInTurn(["speusippus", "platonic-school"]);
		expect(playerView(state, 0).scores).toEqual([2, 0]);
		expect(playerView(state, 0).combinations[0]).toMatchObject([
			{ points: 2, founder: false },
		]);
	});

	it("scores 3 for a Philosopher with one of their Ideas, in either order", () => {
		expect(
			playerView(playInTurn(["plato", "theory-of-forms"]).state, 0).scores,
		).toEqual([3, 0]);
		expect(
			playerView(playInTurn(["theory-of-forms", "plato"]).state, 0).scores,
		).toEqual([3, 0]);
	});

	it("scores an Idea with each of the Philosophers who held it", () => {
		const { events } = playInTurn(["atom", "democritus", "leucippus"]);
		expect(
			scored(events).map(({ combination, points }) => [combination, points]),
		).toEqual([
			[{ kind: "idea", philosopher: "democritus", idea: "atom" }, 3],
			[{ kind: "idea", philosopher: "leucippus", idea: "atom" }, 3],
		]);
	});

	it("never scores an Idea with its School alone", () => {
		const { state, events } = playInTurn([
			"theory-of-forms",
			"platonic-school",
		]);
		expect(scored(events)).toEqual([]);
		expect(playerView(state, 0).scores).toEqual([0, 0]);
	});

	it("scores Plato, the Platonic School and his two Ideas 3 + 3 + 3 = 9", () => {
		const { state } = playInTurn([
			"platonic-school",
			"theory-of-forms",
			"allegory-of-the-cave",
			"plato",
		]);
		const view = playerView(state, 0);
		expect(view.scores).toEqual([9, 0]);
		expect(view.combinations[0]).toHaveLength(3);
	});
});

describe("Discard step", () => {
	const deck = [
		"air",
		"apeiron",
		"numbers",
		"homoeomeria",
		"know-thyself",
		"thales-theorem",
		"golden-mean",
		"four-causes",
	];
	const start = (rules = defaultRules) =>
		createGame(
			1,
			rules,
			stacked({
				hands: quietHands,
				agora: ["socrates", "plato", "aristotle"],
				deck,
			}),
		);

	/** Seat 0 draws and holds its Cards; Seat 1 draws and plays one. */
	const holdingRounds = (rounds: number): Move[] =>
		Array.from({ length: rounds }, (_, i): Move[] => [
			{ seat: 0, kind: "drawDeck" },
			{ seat: 0, kind: "playNothing" },
			{ seat: 1, kind: "drawDeck" },
			{ seat: 1, kind: "play", card: quietHands[1][i] as string },
		]).flat();

	it("asks for a discard once the Hand is over 7 at the end of the Play step", () => {
		const { state } = run(start(), [
			...holdingRounds(2),
			{ seat: 0, kind: "drawDeck" },
			{ seat: 0, kind: "playNothing" },
		]);
		const view = playerView(state, 0);
		expect(view.hand).toHaveLength(8);
		expect(view.step).toBe("discard");
		expect(view.toAct).toBe(0);
		expect(legalMoves(state)).toEqual(
			view.hand.map((card) => ({ seat: 0, kind: "discard", card })),
		);
	});

	it("removes the discarded Card from the game and passes the turn", () => {
		const { state, events } = run(start(), [
			...holdingRounds(2),
			{ seat: 0, kind: "drawDeck" },
			{ seat: 0, kind: "playNothing" },
			{ seat: 0, kind: "discard", card: "thales" },
		]);
		const view = playerView(state, 1);
		expect(view.opponentHandSize).toBe(7);
		expect(view.discards).toEqual(["thales"]);
		expect(view.toAct).toBe(1);
		expect(events.slice(-2)).toEqual([
			{ kind: "discard", seat: 0, card: "thales" },
			{ kind: "turnChange", seat: 1, turn: 6, step: "draw" },
		]);
	});

	it("skips the Discard step at 7 Cards or fewer", () => {
		const { state } = run(start(), holdingRounds(2));
		expect(playerView(state, 0).hand).toHaveLength(7);
		expect(playerView(state, 0).toAct).toBe(0);
		expect(playerView(state, 0).step).toBe("draw");
	});

	it("follows the Hand limit in the rules config", () => {
		const { state } = run(start({ ...defaultRules, handLimit: 5 }), [
			{ seat: 0, kind: "drawDeck" },
			{ seat: 0, kind: "playNothing" },
		]);
		expect(playerView(state, 0).step).toBe("discard");
	});
});

describe("when the Deck runs out", () => {
	// 3 in the Agora and 2 in the Deck: 5 draws, so the second side's third
	// turn has nothing left to draw.
	const start = () =>
		createGame(
			1,
			defaultRules,
			stacked({
				hands: quietHands,
				agora: ["socrates", "plato", "aristotle"],
				deck: ["strato", "xenocrates"],
			}),
		);
	// Each side plays its quiet Hand in order, so no Hand goes over 7.
	const played: [number, number] = [0, 0];
	const drawAndPlay = (seat: 0 | 1, draw: Move): Move[] => [
		draw,
		{ seat, kind: "play", card: quietHands[seat][played[seat]++] as string },
	];
	beforeEach(() => {
		played.fill(0);
	});

	it("stops refilling the Agora and keeps the draw required from what is left", () => {
		const { state } = run(start(), [
			...drawAndPlay(0, { seat: 0, kind: "drawDeck" }),
			...drawAndPlay(1, { seat: 1, kind: "drawDeck" }),
			...drawAndPlay(0, { seat: 0, kind: "drawAgora", slot: 1 }),
		]);
		expect(playerView(state, 1).agora).toEqual(["socrates", null, "aristotle"]);
		expect(playerView(state, 1).deckSize).toBe(0);
		expect(legalMoves(state)).toEqual([
			{ seat: 1, kind: "drawAgora", slot: 0 },
			{ seat: 1, kind: "drawAgora", slot: 2 },
		]);
	});

	it("skips the draw once nothing can be drawn, and ends when both sides have had as many turns", () => {
		const { state: afterFive, events } = run(start(), [
			...drawAndPlay(0, { seat: 0, kind: "drawDeck" }),
			...drawAndPlay(1, { seat: 1, kind: "drawDeck" }),
			...drawAndPlay(0, { seat: 0, kind: "drawAgora", slot: 0 }),
			...drawAndPlay(1, { seat: 1, kind: "drawAgora", slot: 1 }),
			...drawAndPlay(0, { seat: 0, kind: "drawAgora", slot: 2 }),
		]);
		expect(events.at(-1)).toEqual({
			kind: "turnChange",
			seat: 1,
			turn: 6,
			step: "play",
		});
		expect(playerView(afterFive, 1).step).toBe("play");
		expect(legalMoves(afterFive)).toContainEqual({
			seat: 1,
			kind: "playNothing",
		});

		const { state: over, events: last } = applyMove(afterFive, {
			seat: 1,
			kind: "playNothing",
		});
		expect(playerView(over, 0).step).toBe("over");
		expect(last.at(-1)).toMatchObject({ kind: "gameOver" });
		expect(legalMoves(over)).toEqual([]);
		expect(() => applyMove(over, { seat: 0, kind: "playNothing" })).toThrow(
			IllegalMoveError,
		);
	});
});

/**
 * Plays a whole stacked game: each side plays its listed Cards in order, one
 * per turn, then plays nothing. Draws come from the Deck while it lasts, then
 * from the first Agora slot left; discards drop the newest Card held.
 */
const playOut = (
	hands: [string[], string[]],
	plays: [string[], string[]],
	{ rules = defaultRules, drawable = 10 } = {},
) => {
	const used = new Set([...hands[0], ...hands[1]]);
	const filler = cards
		.map(({ id }) => id)
		.filter((id) => !used.has(id))
		.slice(0, drawable);
	let state = createGame(
		1,
		rules,
		stacked({ hands, agora: filler.slice(0, 3), deck: filler.slice(3) }),
	);
	const queues = [[...plays[0]], [...plays[1]]];
	const events: GameEvent[] = [];
	while (state.step !== "over") {
		const moves = legalMoves(state);
		const queue = queues[state.toAct] as string[];
		const move =
			state.step === "play"
				? (moves.find((m) => m.kind === "play" && m.card === queue[0]) ??
					moves.at(-1))
				: state.step === "discard"
					? moves.at(-1)
					: moves[0];
		if (move?.kind === "play") queue.shift();
		const result = applyMove(state, move as Move);
		state = result.state;
		events.push(...result.events);
	}
	return { state, events, result: playerView(state, 0).result };
};

describe("end of game", () => {
	it("adds +5 for a Complete School and nothing for Cards left in a Hand", () => {
		const { result } = playOut(
			[
				[
					"socratic-school",
					"socrates",
					"plato",
					"platonic-school",
					"theory-of-forms",
				],
				quietHands[1],
			],
			[["socratic-school", "socrates"], []],
		);
		expect(result?.sides[0]).toEqual({
			combinations: [expect.objectContaining({ points: 3, founder: true })],
			combinationPoints: 3,
			completeSchools: [{ school: "socratic-school", points: 5 }],
			compensationPoints: 0,
			total: 8,
		});
		expect(result?.sides[1].total).toBe(0);
		expect(result?.winner).toBe(0);
		expect(result?.decidedBy).toBe("score");
	});

	it("needs every Philosopher of the School for a Complete School, but no Ideas", () => {
		const { result } = playOut(
			[
				["platonic-school", "plato", "speusippus", "socrates", "thales"],
				quietHands[1],
			],
			[["platonic-school", "plato", "speusippus"], []],
		);
		expect(result?.sides[0].completeSchools).toEqual([]);
		expect(result?.sides[0].total).toBe(5);
	});

	it("decides a tied score by Combinations made", () => {
		const { result } = playOut(
			[
				[
					"platonic-school",
					"speusippus",
					"xenocrates",
					"eleatic-school",
					"melissus",
				],
				[
					"plato",
					"theory-of-forms",
					"allegory-of-the-cave",
					"thales",
					"heraclitus",
				],
			],
			[
				[
					"platonic-school",
					"speusippus",
					"xenocrates",
					"eleatic-school",
					"melissus",
				],
				["plato", "theory-of-forms", "allegory-of-the-cave"],
			],
		);
		expect(result?.sides.map((side) => side.total)).toEqual([6, 6]);
		expect(result?.sides.map((side) => side.combinations.length)).toEqual([
			3, 2,
		]);
		expect(result?.winner).toBe(0);
		expect(result?.decidedBy).toBe("combinations");
	});

	it("is a draw when the score and the Combinations made are both equal", () => {
		const { result, events } = playOut(
			[
				["plato", "theory-of-forms", "thales", "heraclitus", "zeno"],
				["aristotle", "four-causes", "anaximenes", "cratylus", "melissus"],
			],
			[
				["plato", "theory-of-forms"],
				["aristotle", "four-causes"],
			],
		);
		expect(result?.winner).toBeNull();
		expect(result?.decidedBy).toBe("draw");
		expect(events.at(-1)).toEqual({ kind: "gameOver", result });
	});

	it("can scale the Complete School bonus by School size", () => {
		const hands: [string[], string[]] = [
			["pythagorean-school", "pythagoras", "philolaus", "thales", "zeno"],
			["anaximenes", "cratylus", "melissus", "strato", "anaxagoras"],
		];
		const plays: [string[], string[]] = [
			["pythagorean-school", "pythagoras", "philolaus"],
			[],
		];
		expect(playOut(hands, plays).result?.sides[0].total).toBe(3 + 2 + 5);
		const scaled = {
			...defaultRules,
			completeSchoolBonus: { kind: "perPhilosopher", points: 2 },
		} as const;
		expect(
			playOut(hands, plays, { rules: scaled }).result?.sides[0].completeSchools,
		).toEqual([{ school: "pythagorean-school", points: 4 }]);
	});

	it("plays a full shuffled game to the end with equal turns", () => {
		let state = createGame(7, defaultRules);
		while (state.step !== "over") {
			state = applyMove(state, legalMoves(state)[0] as Move).state;
		}
		const view = playerView(state, 0);
		expect(view.deckSize).toBe(0);
		expect(view.agora.every((slot) => slot === null)).toBe(true);
		// The second side finished the last turn, so both had as many turns.
		expect(view.turn % 2).toBe(0);
		expect(view.toAct).not.toBe(view.firstSeat);
	});
});

describe("illegal moves", () => {
	const state = createGame(
		1,
		defaultRules,
		stacked({
			hands: quietHands,
			agora: ["socrates", "plato", "aristotle"],
			deck: ["strato", "xenocrates"],
		}),
	);
	const rejects = (on: GameState, move: Move, reason: IllegalMoveReason) => {
		expect(() => applyMove(on, move)).toThrow(IllegalMoveError);
		try {
			applyMove(on, move);
		} catch (error) {
			expect((error as IllegalMoveError).reason).toBe(reason);
		}
	};

	it("rejects a move out of turn", () => {
		rejects(state, { seat: 1, kind: "drawDeck" }, "not-your-turn");
	});

	it("rejects a move for the wrong step", () => {
		rejects(state, { seat: 0, kind: "play", card: "thales" }, "wrong-step");
		rejects(state, { seat: 0, kind: "playNothing" }, "wrong-step");
		rejects(state, { seat: 0, kind: "discard", card: "thales" }, "wrong-step");
		const drawn = applyMove(state, { seat: 0, kind: "drawDeck" }).state;
		rejects(drawn, { seat: 0, kind: "drawDeck" }, "wrong-step");
		rejects(drawn, { seat: 0, kind: "discard", card: "thales" }, "wrong-step");
	});

	it("rejects playing a Card that isn't in the Hand", () => {
		const drawn = applyMove(state, { seat: 0, kind: "drawDeck" }).state;
		rejects(
			drawn,
			{ seat: 0, kind: "play", card: "anaximander" },
			"card-not-in-hand",
		);
		rejects(
			drawn,
			{ seat: 0, kind: "play", card: "socrates" },
			"card-not-in-hand",
		);
	});

	it("rejects drawing from an Agora slot that doesn't exist or is empty", () => {
		rejects(state, { seat: 0, kind: "drawAgora", slot: 3 }, "empty-slot");
	});
});

describe("playerView", () => {
	const state = createGame(42, defaultRules);

	it("shows a side its own Hand but only the size of the other", () => {
		for (const seat of [0, 1] as const) {
			const view = playerView(state, seat);
			const json = JSON.stringify(view);
			const other = playerView(state, seat === 0 ? 1 : 0);
			for (const card of other.hand) {
				expect(json).not.toContain(`"${card}"`);
			}
		}
	});

	it("never holds the Deck order or the random number generator", () => {
		const json = JSON.stringify(playerView(state, 0));
		for (const card of state.deck) expect(json).not.toContain(`"${card}"`);
		expect(playerView(state, 0)).not.toHaveProperty("deck");
		expect(playerView(state, 0)).not.toHaveProperty("rng");
	});
});

/** A seeded game played to the end, taking a "random" legal move each time. */
const replay = (seed: number) => {
	let state = createGame(seed, defaultRules);
	const events: GameEvent[] = [];
	let i = 0;
	while (state.step !== "over") {
		const moves = legalMoves(state);
		const result = applyMove(state, moves[(i++ * 7919) % moves.length] as Move);
		state = result.state;
		events.push(...result.events);
	}
	return { state, events };
};

describe("determinism", () => {
	it("deals the same game from the same seed, and a different one from another", () => {
		expect(createGame(5, defaultRules)).toEqual(createGame(5, defaultRules));
		expect(createGame(5, defaultRules)).not.toEqual(
			createGame(6, defaultRules),
		);
	});

	it("gives the same state and events for the same seed and moves", () => {
		expect(replay(123)).toEqual(replay(123));
	});

	it("survives a JSON round trip at every step", () => {
		let state = createGame(9, defaultRules);
		while (state.step !== "over") {
			const copy = JSON.parse(JSON.stringify(state)) as GameState;
			expect(copy).toEqual(state);
			const move = legalMoves(state).at(-1) as Move;
			const original = applyMove(state, move);
			const roundTripped = applyMove(copy, move);
			expect(roundTripped).toEqual(original);
			state = original.state;
		}
	});
});

describe("rules config", () => {
	it("deals the starting Hand and Agora sizes it sets", () => {
		const state = createGame(3, {
			...defaultRules,
			startingHand: 4,
			agoraSize: 4,
		});
		const view = playerView(state, 0);
		expect(view.hand).toHaveLength(4);
		expect(view.agora).toHaveLength(4);
		expect(view.deckSize).toBe(49 - 8 - 4);
	});

	const withCompensation = (
		secondPlayerCompensation: RulesConfig["secondPlayerCompensation"],
	) =>
		createGame(
			1,
			{ ...defaultRules, secondPlayerCompensation },
			{
				...stacked({
					hands: quietHands,
					agora: ["socrates", "plato", "aristotle"],
					deck: ["strato", "xenocrates", "speusippus", "air"],
				}),
			},
		);

	it("gives nothing for going second by default", () => {
		const view = playerView(withCompensation({ kind: "none" }), 1);
		expect(view.hand).toHaveLength(5);
		expect(view.toAct).toBe(0);
	});

	it("can give the second side one more starting Card", () => {
		const state = withCompensation({ kind: "extraCard" });
		expect(playerView(state, 1).hand).toHaveLength(6);
		expect(playerView(state, 0).hand).toHaveLength(5);
		expect(playerView(state, 0).agora).toHaveLength(3);
	});

	it("can give the second side a draw from the Agora before the first turn", () => {
		const state = withCompensation({ kind: "agoraFirstDraw" });
		expect(playerView(state, 0)).toMatchObject({
			toAct: 1,
			step: "draw",
			turn: 1,
			compensationDraw: true,
		});
		expect(legalMoves(state)).toEqual(
			[0, 1, 2].map((slot) => ({ seat: 1, kind: "drawAgora", slot })),
		);

		const { state: after, events } = applyMove(state, {
			seat: 1,
			kind: "drawAgora",
			slot: 1,
		});
		expect(playerView(after, 1).hand).toContain("plato");
		expect(playerView(after, 1).agora).toEqual([
			"socrates",
			"strato",
			"aristotle",
		]);
		expect(playerView(after, 0)).toMatchObject({
			toAct: 0,
			step: "draw",
			turn: 1,
			compensationDraw: false,
		});
		expect(events.at(-1)).toEqual({
			kind: "turnChange",
			seat: 0,
			turn: 1,
			step: "draw",
		});
	});

	it("can give the second side points at the end", () => {
		const hands: [string[], string[]] = [quietHands[0], quietHands[1]];
		const rules = {
			...defaultRules,
			secondPlayerCompensation: { kind: "extraPoints", points: 2 },
		} as const;
		const { result } = playOut(hands, [[], []], { rules });
		expect(result?.sides.map((side) => side.compensationPoints)).toEqual([
			0, 2,
		]);
		expect(result?.winner).toBe(1);
	});
});

describe("stacked setup", () => {
	it("rejects a stacked Deck with an unknown or repeated Card", () => {
		const deck = [...quietHands[0], ...quietHands[1], "socrates", "plato"];
		expect(() =>
			createGame(1, defaultRules, { deck: [...deck, "plato"] }),
		).toThrow(/plato/);
		expect(() =>
			createGame(1, defaultRules, { deck: [...deck, "nobody"] }),
		).toThrow(/nobody/);
	});
});

describe("when nothing can be drawn from the start", () => {
	const noDraws = stacked({ hands: quietHands, agora: [] });

	it("starts the first turn on the Play step", () => {
		const state = createGame(1, { ...defaultRules, agoraSize: 0 }, noDraws);
		expect(playerView(state, 0)).toMatchObject({ toAct: 0, step: "play" });
		expect(legalMoves(state)).toContainEqual({ seat: 0, kind: "playNothing" });
	});

	it("skips the Agora compensation draw when the Agora is empty", () => {
		const rules = {
			...defaultRules,
			agoraSize: 0,
			secondPlayerCompensation: { kind: "agoraFirstDraw" },
		} as const;
		const state = createGame(3, rules);
		expect(playerView(state, 0)).toMatchObject({
			toAct: state.firstSeat,
			step: "draw",
			compensationDraw: false,
		});
		expect(legalMoves(state)).toEqual([
			{ seat: state.firstSeat, kind: "drawDeck" },
		]);
	});

	it("always offers a legal move until the game is over", () => {
		const configs = [
			{ ...defaultRules, agoraSize: 0 },
			{
				...defaultRules,
				agoraSize: 0,
				secondPlayerCompensation: { kind: "agoraFirstDraw" },
			},
			{ ...defaultRules, startingHand: 24, agoraSize: 1 },
		] as const;
		for (const rules of configs) {
			let state = createGame(11, rules);
			while (state.step !== "over") {
				const moves = legalMoves(state);
				expect(moves.length).toBeGreaterThan(0);
				state = applyMove(state, moves[0] as Move).state;
			}
		}
	});
});

describe("the state is never shared", () => {
	it("keeps the game unchanged when a view or the rules passed in are changed", () => {
		const rules = structuredClone(defaultRules);
		const state = createGame(4, rules);
		rules.handLimit = 1;
		const view = playerView(state, 0);
		view.rules.handLimit = 2;
		expect(playerView(state, 0).rules.handLimit).toBe(7);
		expect(defaultRules.handLimit).toBe(7);
	});

	it("keeps the game unchanged when its events are changed", () => {
		const { state, events } = playInSharedTest();
		const scored = events.find((event) => event.kind === "combination");
		if (scored?.kind === "combination") scored.scored.points = 100;
		expect(playerView(state, 0).scores).toEqual([3, 0]);
	});
});

/** Seat 0 plays the Platonic School, then Plato: one Combination worth 3. */
const playInSharedTest = () =>
	run(
		createGame(
			1,
			defaultRules,
			stacked({
				hands: [
					["platonic-school", "plato", "thales", "melissus", "pythagoras"],
					quietHands[1],
				],
				agora: ["socrates", "aristotle", "air"],
				deck: ["apeiron", "numbers", "homoeomeria", "know-thyself"],
			}),
		),
		[
			{ seat: 0, kind: "drawDeck" },
			{ seat: 0, kind: "play", card: "platonic-school" },
			{ seat: 1, kind: "drawDeck" },
			{ seat: 1, kind: "playNothing" },
			{ seat: 0, kind: "drawDeck" },
			{ seat: 0, kind: "play", card: "plato" },
		],
	);

describe("seeds", () => {
	it.each([1.5, -1, 2 ** 32, Number.NaN])("rejects the seed %s", (seed) => {
		expect(() => createGame(seed, defaultRules)).toThrow(RangeError);
	});

	it("accepts every 32-bit whole number", () => {
		expect(() => createGame(0, defaultRules)).not.toThrow();
		expect(() => createGame(2 ** 32 - 1, defaultRules)).not.toThrow();
	});
});

describe("pointsIfPlayed", () => {
	// Seat 0 plays the Platonic School and the Theory of Forms first, then
	// holds Plato, an Idea of his and Cards that score nothing with them.
	const hand = [
		"platonic-school",
		"theory-of-forms",
		"plato",
		"allegory-of-the-cave",
		"thales",
	];
	const otherHand = ["anaximenes", "cratylus", "melissus", "strato", "zeno"];
	const ready = () =>
		run(
			createGame(
				1,
				defaultRules,
				stacked({
					hands: [hand, otherHand],
					agora: ["air", "numbers", "atom"],
					deck: [
						"apeiron",
						"homoeomeria",
						"golden-mean",
						"four-causes",
						"categories-of-being",
					],
				}),
			),
			[
				{ seat: 0, kind: "drawDeck" },
				{ seat: 0, kind: "play", card: "platonic-school" },
				{ seat: 1, kind: "drawDeck" },
				{ seat: 1, kind: "playNothing" },
				{ seat: 0, kind: "drawDeck" },
				{ seat: 0, kind: "play", card: "theory-of-forms" },
				{ seat: 1, kind: "drawDeck" },
				{ seat: 1, kind: "playNothing" },
				{ seat: 0, kind: "drawDeck" },
			],
		).state;

	it("tells what each Hand Card would score now: Plato with his School and Idea 3 + 3", () => {
		const view = playerView(ready(), 0);
		expect(view.hand.map((card) => [card, pointsIfPlayed(view, card)])).toEqual(
			[
				["plato", 6],
				["allegory-of-the-cave", 0],
				["thales", 0],
				["apeiron", 0],
				["golden-mean", 0],
				["categories-of-being", 0],
			],
		);
	});

	it("matches what the engine awards when the Card is played", () => {
		for (let seed = 1; seed <= 20; seed++) {
			let state = createGame(seed, defaultRules);
			for (let move = 0; move < 120 && state.step !== "over"; move++) {
				const view = playerView(state, state.toAct);
				if (state.step === "play") {
					for (const card of view.hand) {
						const { state: after } = applyMove(state, {
							seat: state.toAct,
							kind: "play",
							card,
						});
						const gained =
							playerView(after, state.toAct).scores[state.toAct] -
							view.scores[state.toAct];
						expect(pointsIfPlayed(view, card)).toBe(gained);
					}
				}
				const [next] = legalMoves(state);
				if (!next) break;
				state = applyMove(state, next).state;
			}
		}
	});
});
