import { describe, expect, expectTypeOf, it } from "vitest";
import {
	type Difficulty,
	type GameState,
	type Move,
	type PlayerView,
	type RngState,
	type RulesConfig,
	applyMove,
	chooseComputerMove,
	computerRng,
	createGame,
	defaultRules,
	legalMoves,
	playerView,
} from "./index";
import { run, stacked } from "./scripted";

const difficulties: Difficulty[] = ["easy", "normal", "hard"];

describe("chooseComputerMove", () => {
	it.each(difficulties)("returns a legal move on %s", (difficulty) => {
		const state = createGame(7, defaultRules);
		const view = playerView(state, state.toAct);
		const { move } = chooseComputerMove(view, difficulty, computerRng(1, 0));
		expect(legalMoves(state)).toContainEqual(move);
	});

	it("seeds each seat's Computer from the game's seed", () => {
		expect(computerRng(7, 0)).toBe(computerRng(7, 0));
		expect(computerRng(7, 0)).not.toBe(computerRng(7, 1));
		expect(computerRng(7, 0)).not.toBe(computerRng(8, 0));
	});

	it("refuses to move out of turn", () => {
		const state = createGame(7, defaultRules);
		const view = playerView(state, state.toAct === 0 ? 1 : 0);
		expect(() =>
			chooseComputerMove(view, "normal", computerRng(1, 0)),
		).toThrow();
	});

	it("only accepts a player view", () => {
		// Checked by the typecheck: the Computer never sees the full game state.
		expectTypeOf(chooseComputerMove).parameter(0).toEqualTypeOf<PlayerView>();
		expectTypeOf<GameState>().not.toExtend<PlayerView>();
	});
});

/** A scripted game, dealt from a stacked Deck. */
const stackedGame = ({
	rules = defaultRules,
	...cards
}: Parameters<typeof stacked>[0] & { rules?: RulesConfig }) =>
	createGame(1, rules, stacked(cards));

/** The state after these moves. */
const afterMoves = (state: GameState, moves: Move[]) => run(state, moves).state;

/** The Computer's move for the side to act. */
const computerMove = (
	state: GameState,
	difficulty: Difficulty,
	rng: RngState = computerRng(1, 0),
) => chooseComputerMove(playerView(state, state.toAct), difficulty, rng).move;

describe("playing", () => {
	// Seat 0 has Plato in its Area and holds Speusippus (Plato's School, 2
	// points) and the Theory of Forms (Plato's Idea, 3 points).
	const state = afterMoves(
		stackedGame({
			hands: [
				["pythagoras", "heraclitus", "parmenides", "leucippus", "plato"],
				["anaximander", "philolaus", "cratylus", "zeno", "democritus"],
			],
			agora: ["socrates", "aristotle", "strato"],
			deck: [
				"speusippus",
				"melissus",
				"theory-of-forms",
				"anaxagoras",
				"thales",
			],
		}),
		[
			{ seat: 0, kind: "drawDeck" },
			{ seat: 0, kind: "play", card: "plato" },
			{ seat: 1, kind: "drawDeck" },
			{ seat: 1, kind: "playNothing" },
			{ seat: 0, kind: "drawDeck" },
		],
	);

	it.each(["normal", "hard"] as const)(
		"plays the Card that scores the most on %s",
		(difficulty) => {
			expect(computerMove(state, difficulty)).toEqual({
				seat: 0,
				kind: "play",
				card: "theory-of-forms",
			});
		},
	);
});

describe("near the end of the game", () => {
	// The Deck is empty and Seat 0 has one draw left. Plato is in its Area, so
	// the Theory of Forms scores 3 now. Socrates would pair with each of the
	// three Ideas in the Agora, but it can draw only one of them.
	const state = afterMoves(
		stackedGame({
			hands: [
				["plato", "theory-of-forms", "socrates", "pythagoras", "heraclitus"],
				["anaximander", "philolaus", "cratylus", "melissus", "democritus"],
			],
			agora: ["know-thyself", "socratic-method", "virtue-is-knowledge"],
			deck: ["parmenides", "zeno", "leucippus"],
		}),
		[
			{ seat: 0, kind: "drawDeck" },
			{ seat: 0, kind: "play", card: "plato" },
			{ seat: 1, kind: "drawDeck" },
			{ seat: 1, kind: "playNothing" },
			{ seat: 0, kind: "drawDeck" },
		],
	);

	it("scores now rather than count on Agora Cards it can't all draw", () => {
		expect(computerMove(state, "hard")).toEqual({
			seat: 0,
			kind: "play",
			card: "theory-of-forms",
		});
	});
});

describe("denying the opponent", () => {
	// The opponent (Seat 1) has Thales in its Area. Thales's Theorem in Agora
	// slot 1 would score it 3 points, and is worth nothing to Seat 0: its only
	// partner is out of reach.
	const denial = (rules = defaultRules) =>
		afterMoves(
			stackedGame({
				rules,
				hands: [
					[
						"pythagoras",
						"heraclitus",
						"parmenides",
						"leucippus",
						"anaximander",
					],
					["thales", "philolaus", "cratylus", "zeno", "democritus"],
				],
				agora: ["melissus", "thales-theorem", "strato"],
				deck: [
					"xenocrates",
					"speusippus",
					"aristotle",
					"theophrastus",
					"socrates",
					"plato",
					"anaxagoras",
					"anaximenes",
				],
			}),
			[
				{ seat: 0, kind: "drawDeck" },
				{ seat: 0, kind: "playNothing" },
				{ seat: 1, kind: "drawDeck" },
				{ seat: 1, kind: "play", card: "thales" },
			],
		);
	const takesTheorem = { seat: 0, kind: "drawAgora", slot: 1 };
	const seeds = Array.from({ length: 50 }, (_, i) => i);

	it("Hard takes the Agora Card that completes the opponent's Combination", () => {
		expect(computerMove(denial(), "hard")).toEqual(takesTheorem);
	});

	it.each(["easy", "normal"] as const)(
		"%s never takes an Agora Card just to deny it",
		(difficulty) => {
			for (const seed of seeds)
				expect(
					computerMove(denial(), difficulty, computerRng(seed, 0)),
				).not.toEqual(takesTheorem);
		},
	);

	it("reads each difficulty's weights from the rules config", () => {
		const rules: RulesConfig = {
			...defaultRules,
			computer: {
				...defaultRules.computer,
				easy: { noise: 0, denial: 1, completeSchool: 0 },
			},
		};
		expect(computerMove(denial(rules), "easy")).toEqual(takesTheorem);
	});

	it("Hard denies the Card that completes the opponent's School over one worth more Combination points", () => {
		// The opponent has the Heraclitean School, Heraclitus and Thales in its
		// Area. Thales's Theorem in Agora slot 0 would score it 3 points;
		// Cratylus in slot 1 only 2, but it would complete the School for 5 more.
		const state = afterMoves(
			stackedGame({
				hands: [
					["pythagoras", "parmenides", "leucippus", "anaximander", "plato"],
					["heraclitean-school", "heraclitus", "thales", "philolaus", "zeno"],
				],
				agora: ["thales-theorem", "cratylus", "strato"],
				deck: [
					"xenocrates",
					"speusippus",
					"aristotle",
					"theophrastus",
					"socrates",
					"democritus",
					"anaxagoras",
					"anaximenes",
					"melissus",
				],
			}),
			[
				{ seat: 0, kind: "drawDeck" },
				{ seat: 0, kind: "playNothing" },
				{ seat: 1, kind: "drawDeck" },
				{ seat: 1, kind: "play", card: "heraclitean-school" },
				{ seat: 0, kind: "drawDeck" },
				{ seat: 0, kind: "playNothing" },
				{ seat: 1, kind: "drawDeck" },
				{ seat: 1, kind: "play", card: "heraclitus" },
				{ seat: 0, kind: "drawDeck" },
				{ seat: 0, kind: "play", card: "pythagoras" },
				{ seat: 1, kind: "drawDeck" },
				{ seat: 1, kind: "play", card: "thales" },
			],
		);
		expect(computerMove(state, "hard")).toEqual({
			seat: 0,
			kind: "drawAgora",
			slot: 1,
		});
	});

	it.each([-0.1, 1.5])(
		"refuses a noise of %s from the rules config",
		(noise) => {
			const rules: RulesConfig = {
				...defaultRules,
				computer: {
					...defaultRules.computer,
					easy: { ...defaultRules.computer.easy, noise },
				},
			};
			expect(() => computerMove(denial(rules), "easy")).toThrow(RangeError);
		},
	);
});

describe("planning towards Complete Schools", () => {
	// Seat 0 has the Heraclitean School and Heraclitus in its Area, and holds
	// two of Plato's Ideas. The Agora offers Cratylus, the last Card of the
	// School, and Plato, who would pair with both Ideas.
	const school = (rules = defaultRules) =>
		afterMoves(
			stackedGame({
				rules,
				hands: [
					[
						"heraclitean-school",
						"heraclitus",
						"theory-of-forms",
						"allegory-of-the-cave",
						"pythagoras",
					],
					["anaximander", "philolaus", "thales", "zeno", "democritus"],
				],
				agora: ["cratylus", "plato", "strato"],
				deck: [
					"xenocrates",
					"speusippus",
					"aristotle",
					"theophrastus",
					"socrates",
					"melissus",
					"anaxagoras",
					"anaximenes",
				],
			}),
			[
				{ seat: 0, kind: "drawDeck" },
				{ seat: 0, kind: "play", card: "heraclitean-school" },
				{ seat: 1, kind: "drawDeck" },
				{ seat: 1, kind: "playNothing" },
				{ seat: 0, kind: "drawDeck" },
				{ seat: 0, kind: "play", card: "heraclitus" },
				{ seat: 1, kind: "drawDeck" },
				{ seat: 1, kind: "playNothing" },
			],
		);
	const takesCratylus = { seat: 0, kind: "drawAgora", slot: 0 };

	it("Hard takes the Card that completes a School", () => {
		expect(computerMove(school(), "hard")).toEqual(takesCratylus);
	});

	it("takes the Ideas' Philosopher instead without the Complete School weight", () => {
		const rules: RulesConfig = {
			...defaultRules,
			computer: {
				...defaultRules.computer,
				hard: { ...defaultRules.computer.hard, completeSchool: 0 },
			},
		};
		expect(computerMove(school(rules), "hard")).toEqual({
			seat: 0,
			kind: "drawAgora",
			slot: 1,
		});
	});
});

/**
 * Plays a whole game with the Computer in both seats, checking every move is
 * legal. Returns the moves made and the final state.
 */
const computerGame = (seed: number, players: [Difficulty, Difficulty]) => {
	let state = createGame(seed, defaultRules);
	// Each seat's Computer keeps its own generator, seeded from the game's.
	const rngs = [computerRng(seed, 0), computerRng(seed, 1)];
	const moves: Move[] = [];
	while (state.step !== "over") {
		if (moves.length > 500) throw new Error("The game never ended");
		const seat = state.toAct;
		const { move, rng } = chooseComputerMove(
			playerView(state, seat),
			players[seat],
			rngs[seat] as RngState,
		);
		rngs[seat] = rng;
		expect(legalMoves(state)).toContainEqual(move);
		moves.push(move);
		state = applyMove(state, move).state;
	}
	return { moves, state };
};

describe("Computer against Computer", () => {
	const pairings: [Difficulty, Difficulty][] = [
		["easy", "easy"],
		["normal", "normal"],
		["hard", "hard"],
		["easy", "hard"],
	];

	describe.each(pairings)("%s against %s", (first, second) => {
		it.each([1, 2, 3])(
			"finishes legally and replays identically from seed %i",
			(seed) => {
				const game = computerGame(seed, [first, second]);
				expect(game.state.result).not.toBeNull();
				expect(computerGame(seed, [first, second])).toEqual(game);
			},
		);
	});
});
