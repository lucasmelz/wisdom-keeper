import { describe, expect, it } from "vitest";
import type { ScoredCombination } from "../engine";
import { playScore } from "./CombinationLine";

// One play can form several Combinations at once: the table shows a single
// "+n" for the play, with all their points, beside the Card played.

const scored = (
	combination: ScoredCombination["combination"],
	points: number,
): ScoredCombination => ({ combination, points, founder: false, turn: 1 });

describe("what one play scored", () => {
	it("adds up a Philosopher's School and Idea, beside the Philosopher", () => {
		expect(
			playScore([
				scored(
					{ kind: "school", philosopher: "plato", school: "platonic-school" },
					3,
				),
				scored(
					{ kind: "idea", philosopher: "plato", idea: "theory-of-forms" },
					3,
				),
			]),
		).toEqual({ points: 6, beside: ["plato"] });
	});

	it("adds up an Idea with each Philosopher who held it, beside the Idea", () => {
		expect(
			playScore([
				scored({ kind: "idea", philosopher: "plato", idea: "golden-mean" }, 2),
				scored(
					{ kind: "idea", philosopher: "aristotle", idea: "golden-mean" },
					3,
				),
			]),
		).toEqual({ points: 5, beside: ["golden-mean"] });
	});

	it("puts a lone Combination's points between its two Cards", () => {
		expect(
			playScore([
				scored(
					{ kind: "school", philosopher: "thales", school: "ionian-school" },
					5,
				),
			]),
		).toEqual({ points: 5, beside: ["thales", "ionian-school"] });
	});
});
