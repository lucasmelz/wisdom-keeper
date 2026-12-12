import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type RulesConfig,
	type Seat,
	createGame,
	defaultRules,
} from "../engine";
import { stacked } from "../engine/scripted";
import type { Sound } from "../shared/sound";
import { type ComputerGame, createComputerGame } from "./computerGame";
import { combinationShowTime } from "./tableGame";

// Dropping a dragged Card on the table, through the game store: each drag
// has one place it can land on each step, and lands only on your move.

/** The first seed whose game starts with this side: 0 is you. */
const seedWhereFirst = (seat: Seat, rules: RulesConfig = defaultRules) => {
	for (let seed = 1; ; seed++) {
		if (createGame(seed, rules).firstSeat === seat) return seed;
	}
};

const quick = { think: [0, 0] as [number, number], take: 0, move: 0 };

let game: ReturnType<typeof createComputerGame>;
const state = (): ComputerGame => game.getState();

const start = (first: Seat, rules: RulesConfig = defaultRules) => {
	game = createComputerGame({
		seed: seedWhereFirst(first, rules),
		difficulty: "normal",
		rules,
		timing: quick,
	});
	state().start();
};

/** Lets the Computer take its whole turn. */
const computerTakesItsTurn = () => vi.runAllTimers();

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
	state().dispose();
	vi.useRealTimers();
});

describe("dropping a dragged Card", () => {
	it("draws from the Deck when the Deck is dropped on your Hand", () => {
		start(0);
		const before = state().view.hand.length;

		expect(state().drop({ kind: "deck" }, "hand")).toBe(true);

		expect(state().view.hand).toHaveLength(before + 1);
		expect(state().view.step).toBe("play");
	});

	it("draws an Agora Card when it is dropped on your Hand", () => {
		start(0);
		const card = state().view.agora[1];

		expect(state().drop({ kind: "agora", slot: 1 }, "hand")).toBe(true);

		expect(state().view.hand).toContain(card);
	});

	it("plays a Hand Card when it is dropped on your Area", () => {
		start(0);
		state().drop({ kind: "deck" }, "hand");
		const card = state().view.hand[0];
		if (card === undefined) throw new Error("No Card in the Hand");

		expect(state().drop({ kind: "hand", card }, "area")).toBe(true);

		expect(state().view.areas[0]).toContain(card);
		expect(state().opponent.busy).toBe(true);
	});

	it("discards a Hand Card when it is dropped on the discard pile", () => {
		start(0);
		for (let turn = 0; turn < 3; turn++) {
			state().drop({ kind: "deck" }, "hand");
			state().playNothing();
			computerTakesItsTurn();
		}
		expect(state().view.step).toBe("discard");
		const card = state().view.hand[0];
		if (card === undefined) throw new Error("No Card in the Hand");

		expect(state().drop({ kind: "hand", card }, "discards")).toBe(true);

		expect(state().view.discards).toContain(card);
	});

	it("does nothing where the Card can't go on this step", () => {
		start(0);
		const card = state().view.hand[0];
		if (card === undefined) throw new Error("No Card in the Hand");

		expect(state().drop({ kind: "deck" }, "area")).toBe(false);
		expect(state().drop({ kind: "agora", slot: 0 }, "discards")).toBe(false);
		expect(state().drop({ kind: "hand", card }, "area")).toBe(false);
		expect(state().view.step).toBe("draw");
	});

	it("does nothing on the Computer's turn", () => {
		start(1);

		expect(state().drop({ kind: "deck" }, "hand")).toBe(false);
		expect(state().opponent.busy).toBe(true);
	});

	it("only takes an Agora Card on a second player's compensation draw", () => {
		start(1, {
			...defaultRules,
			secondPlayerCompensation: { kind: "agoraFirstDraw" },
		});
		expect(state().view.compensationDraw).toBe(true);

		expect(state().dropTarget({ kind: "deck" })).toBeNull();
		expect(state().drop({ kind: "deck" }, "hand")).toBe(false);
		expect(state().dropTarget({ kind: "agora", slot: 0 })).toBe("hand");
	});

	it("says where each drag can land on your step", () => {
		start(0);
		const card = state().view.hand[0];
		if (card === undefined) throw new Error("No Card in the Hand");

		expect(state().dropTarget({ kind: "deck" })).toBe("hand");
		expect(state().dropTarget({ kind: "hand", card })).toBeNull();

		state().drop({ kind: "deck" }, "hand");
		expect(state().dropTarget({ kind: "deck" })).toBeNull();
		expect(state().dropTarget({ kind: "hand", card })).toBe("area");
	});
});

// Your Hand holds the Platonic School and Plato, which score 3 together; the
// Computer's Hand holds Philosophers of other Schools, and nothing it can
// draw scores with them.
const platoGame = (sounds: Sound[] = []) => {
	game = createComputerGame({
		seed: 1,
		difficulty: "easy",
		timing: quick,
		setup: stacked({
			hands: [
				["platonic-school", "plato", "thales", "zeno", "strato"],
				["anaximenes", "cratylus", "melissus", "democritus", "speusippus"],
			],
			agora: ["numbers", "apeiron", "homoeomeria"],
			deck: [
				"golden-mean",
				"four-causes",
				"categories-of-being",
				"socratic-method",
				"know-thyself",
			],
		}),
		playSound: (sound) => sounds.push(sound),
	});
	state().start();
	return sounds;
};

/** Draws from the Deck and plays a Card from your Hand. */
const drawAndPlay = (card: string) => {
	state().drawDeck();
	state().tapHand(card);
	state().tapHand(card);
};

describe("sound effects", () => {
	it("plays a draw, then a drop, for your moves", () => {
		const sounds = platoGame();

		state().drawDeck();
		expect(sounds).toEqual(["draw"]);

		state().tapHand("thales");
		state().confirm();
		expect(sounds).toEqual(["draw", "drop"]);
	});

	it("plays the Computer's moves too", () => {
		const sounds = platoGame();
		drawAndPlay("thales");

		computerTakesItsTurn();

		expect(sounds.slice(2, 3)).toEqual(["draw"]);
	});

	it("plays the Combination sound in place of the drop when a Combination forms", () => {
		const sounds = platoGame();
		drawAndPlay("platonic-school");
		computerTakesItsTurn();
		sounds.length = 0;

		drawAndPlay("plato");

		expect(sounds).toEqual(["draw", "combination"]);
	});

	it("ends the game with victory when you win, game over otherwise", () => {
		for (const seed of [1, 2, 3, 4, 5, 6]) {
			const sounds: Sound[] = [];
			game = createComputerGame({
				seed,
				difficulty: "easy",
				timing: quick,
				playSound: (sound) => sounds.push(sound),
			});
			state().start();
			for (let turn = 0; turn < 200 && state().view.result === null; turn++) {
				computerTakesItsTurn();
				const { step, hand } = state().view;
				if (step === "draw") {
					state().drawDeck();
					for (const slot of [0, 1, 2])
						if (state().view.step === "draw") state().drawAgora(slot);
				} else if (step === "play") state().playNothing();
				else if (step === "discard" && hand[0]) {
					state().tapHand(hand[0]);
					state().confirm();
				}
			}
			const { result, seat } = state().view;
			expect(sounds.at(-1)).toBe(
				result?.winner === seat ? "victory" : "gameover",
			);
			expect(
				sounds.filter((sound) => sound === "victory" || sound === "gameover"),
			).toHaveLength(1);
			state().dispose();
		}
	});
});

describe("a Combination formed", () => {
	it("is shown with its side and points, then put away after a few seconds", () => {
		platoGame();
		drawAndPlay("platonic-school");
		computerTakesItsTurn();
		expect(state().formed).toBeNull();

		drawAndPlay("plato");

		expect(state().formed).toMatchObject({
			seat: 0,
			combinations: [
				{
					combination: {
						kind: "school",
						philosopher: "plato",
						school: "platonic-school",
					},
					points: 3,
					founder: true,
				},
			],
		});
		vi.advanceTimersByTime(combinationShowTime - 1);
		expect(state().formed).not.toBeNull();
		vi.advanceTimersByTime(1);
		expect(state().formed).toBeNull();
	});

	it("shows the Computer's Combinations the same way", () => {
		game = createComputerGame({
			seed: 1,
			difficulty: "normal",
			timing: quick,
			setup: stacked({
				hands: [
					["thales", "zeno", "strato", "cratylus", "melissus"],
					["platonic-school", "plato", "anaximenes", "democritus", "air"],
				],
				agora: ["numbers", "atom", "apeiron"],
				deck: [
					"homoeomeria",
					"golden-mean",
					"four-causes",
					"fire-as-symbol-of-change",
					"being-is-one",
					"know-thyself",
				],
			}),
			playSound: () => {},
		});
		state().start();
		const seen: number[] = [];
		const stop = game.subscribe(({ formed }) => {
			if (formed) seen.push(formed.seat);
		});
		for (let turn = 0; turn < 4; turn++) {
			state().drawDeck();
			state().playNothing();
			vi.advanceTimersByTime(1);
		}
		stop();

		expect(seen).toContain(1);
	});
});

describe("the history drawer", () => {
	it("opens and closes with H, in either case", () => {
		platoGame();

		expect(state().pressKey("h")).toBe(true);
		expect(state().history).toBe(true);
		expect(state().pressKey("H")).toBe(true);
		expect(state().history).toBe(false);
	});

	it("closes with Esc", () => {
		platoGame();
		state().setHistory(true);

		expect(state().pressKey("Escape")).toBe(true);

		expect(state().history).toBe(false);
	});

	it("opens on the Computer's turn too", () => {
		platoGame();
		drawAndPlay("thales");
		expect(state().opponent.busy).toBe(true);

		state().pressKey("h");

		expect(state().history).toBe(true);
	});

	it("leaves the table playable while it is open", () => {
		platoGame();
		state().setHistory(true);

		state().pressKey("d");

		expect(state().view.step).toBe("play");
		expect(state().history).toBe(true);
	});
});

describe("the history drawer on your Discard step", () => {
	/** Plays nothing each turn until your Hand is over the limit. */
	const toDiscard = () => {
		start(0);
		for (let turn = 0; turn < 3; turn++) {
			state().drawDeck();
			state().playNothing();
			computerTakesItsTurn();
		}
		state().drawDeck();
		state().playNothing();
		if (state().view.step !== "discard")
			throw new Error("Expected the Discard step");
	};

	it("doesn't open with H while you pick a Card to discard", () => {
		toDiscard();

		expect(state().pressKey("h")).toBe(false);

		expect(state().history).toBe(false);
	});

	it("closes when your Discard step starts", () => {
		start(0);
		state().setHistory(true);
		for (let turn = 0; turn < 4 && state().view.step !== "discard"; turn++) {
			state().drawDeck();
			state().playNothing();
			computerTakesItsTurn();
		}

		expect(state().view.step).toBe("discard");
		expect(state().history).toBe(false);
	});
});
