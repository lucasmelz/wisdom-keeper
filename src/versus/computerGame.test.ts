import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type RulesConfig,
	type Seat,
	createGame,
	defaultRules,
} from "../engine";
import { type ComputerGame, createComputerGame } from "./computerGame";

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
		expect(state().computer.busy).toBe(true);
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
		expect(state().computer.busy).toBe(true);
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
