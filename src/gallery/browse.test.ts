import { describe, expect, it } from "vitest";
import {
	allCards,
	cardMeta,
	chaptersOf,
	filterLabel,
	kindCounts,
	shownCards,
} from "./browse";
import { studyOrder } from "./study";

describe("shownCards", () => {
	it("shows every Card in study order with no filter", () => {
		expect(shownCards(allCards)).toEqual(studyOrder);
	});

	it("combines the type and the School", () => {
		expect(
			shownCards({ kind: "philosopher", school: "platonic-school" }),
		).toEqual(["plato", "speusippus", "xenocrates"]);
	});

	it("keeps study order within a type", () => {
		expect(shownCards({ kind: "school", school: "all" })).toEqual([
			"ionian-school",
			"pythagorean-school",
			"heraclitean-school",
			"eleatic-school",
			"pluralist-school",
			"socratic-school",
			"platonic-school",
			"peripatetic-school",
		]);
	});
});

describe("kindCounts", () => {
	it("counts the Cards of each type", () => {
		expect(kindCounts).toEqual({
			all: 49,
			philosopher: 20,
			school: 8,
			idea: 21,
		});
	});
});

describe("chaptersOf", () => {
	it("gives one chapter per School, numbered in study order", () => {
		const chapters = chaptersOf(allCards);

		expect(chapters.map(({ school, numeral }) => [school, numeral])).toEqual([
			["ionian-school", "I"],
			["pythagorean-school", "II"],
			["heraclitean-school", "III"],
			["eleatic-school", "IV"],
			["pluralist-school", "V"],
			["socratic-school", "VI"],
			["platonic-school", "VII"],
			["peripatetic-school", "VIII"],
		]);
		expect(chapters[3]).toMatchObject({
			cards: [
				"eleatic-school",
				"parmenides",
				"zeno",
				"melissus",
				"being-is-one",
			],
			philosophers: 3,
			ideas: 1,
		});
	});

	it("keeps each School's numeral and counts when filtered, and drops empty chapters", () => {
		expect(
			chaptersOf({ kind: "philosopher", school: "eleatic-school" }),
		).toEqual([
			{
				school: "eleatic-school",
				numeral: "IV",
				cards: ["parmenides", "zeno", "melissus"],
				philosophers: 3,
				ideas: 1,
			},
		]);
	});
});

describe("cardMeta", () => {
	it.each([
		["thales", "English", "Philosopher · born c. 624 BC"],
		["thales-theorem", "English", "Idea · Thales of Miletus"],
		["four-causes", "English", "Idea · Aristotle, Theophrastus"],
		["ionian-school", "English", "School · founded by Thales of Miletus"],
		["plato", "Portuguese", "Filósofo · Nascimento: c. 428 a.C."],
		["theory-of-forms", "Portuguese", "Ideia · Platão"],
		["platonic-school", "Spanish", "Escuela · fundada por Platón"],
	] as const)("describes %s in %s", (id, language, meta) => {
		expect(cardMeta(id, language)).toBe(meta);
	});
});

describe("filterLabel", () => {
	it.each([
		[allCards, "English", "All"],
		[{ kind: "philosopher", school: "all" }, "English", "Philosophers"],
		[{ kind: "all", school: "ionian-school" }, "English", "Ionian School"],
		[
			{ kind: "idea", school: "ionian-school" },
			"Spanish",
			"Escuela Jónica · Ideas",
		],
	] as const)("names %o in %s", (filter, language, label) => {
		expect(filterLabel(filter, language)).toBe(label);
	});
});
