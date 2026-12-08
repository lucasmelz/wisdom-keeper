import { describe, expect, it } from "vitest";
import {
	combinationsOf,
	createCatalog,
	ideasOf,
	membersOf,
	themeOf,
} from "./index";

describe("membersOf", () => {
	it("lists the Philosophers of a School", () => {
		expect(membersOf("platonic-school")).toEqual([
			"plato",
			"speusippus",
			"xenocrates",
		]);
	});

	it("lists the only member of the Socratic School", () => {
		expect(membersOf("socratic-school")).toEqual(["socrates"]);
	});
});

describe("ideasOf", () => {
	it("lists the Ideas a Philosopher held", () => {
		expect(ideasOf("plato")).toEqual([
			"theory-of-forms",
			"allegory-of-the-cave",
		]);
	});

	it("includes Ideas shared with other Philosophers", () => {
		expect(ideasOf("theophrastus")).toEqual(["four-causes", "golden-mean"]);
		expect(ideasOf("aristotle")).toEqual([
			"four-causes",
			"golden-mean",
			"categories-of-being",
		]);
	});
});

describe("combinationsOf", () => {
	it("pairs a Philosopher with their School and each of their Ideas", () => {
		expect(combinationsOf("plato")).toEqual([
			{ kind: "school", philosopher: "plato", school: "platonic-school" },
			{ kind: "idea", philosopher: "plato", idea: "theory-of-forms" },
			{ kind: "idea", philosopher: "plato", idea: "allegory-of-the-cave" },
		]);
	});

	it("pairs a School with each of its Philosophers", () => {
		expect(combinationsOf("pythagorean-school")).toEqual([
			{
				kind: "school",
				philosopher: "pythagoras",
				school: "pythagorean-school",
			},
			{
				kind: "school",
				philosopher: "philolaus",
				school: "pythagorean-school",
			},
		]);
	});

	it("pairs an Idea with each Philosopher who held it", () => {
		expect(combinationsOf("atom")).toEqual([
			{ kind: "idea", philosopher: "democritus", idea: "atom" },
			{ kind: "idea", philosopher: "leucippus", idea: "atom" },
		]);
	});

	it("never pairs an Idea with its School", () => {
		expect(combinationsOf("theory-of-forms")).toEqual([
			{ kind: "idea", philosopher: "plato", idea: "theory-of-forms" },
		]);
	});

	it("gives nothing for an unknown id", () => {
		expect(combinationsOf("nobody")).toEqual([]);
	});
});

describe("themeOf", () => {
	it("gives a School its own theme", () => {
		expect(themeOf("eleatic-school")).toEqual({
			background: "assets/backgrounds/eleaticsBackground.jpg",
			fontColor: "black",
		});
	});

	it("passes a School's theme to its Philosophers and Ideas", () => {
		const peripatetic = {
			background: "assets/backgrounds/aristotelicBackground.jpg",
			fontColor: "black",
		};
		expect(themeOf("strato")).toEqual(peripatetic);
		expect(themeOf("golden-mean")).toEqual(peripatetic);
	});

	it("lets a Philosopher or Idea override part of it", () => {
		const catalog = createCatalog([
			{
				id: "stoa",
				kind: "school",
				picture: "stoa.jpg",
				founder: "zeno-of-citium",
				theme: { background: "painted-porch.jpg", fontColor: "black" },
			},
			{
				id: "zeno-of-citium",
				kind: "philosopher",
				picture: "zeno.jpg",
				school: "stoa",
				theme: { fontColor: "white" },
			},
			{
				id: "logos",
				kind: "idea",
				picture: "logos.jpg",
				philosophers: ["zeno-of-citium"],
				school: "stoa",
				theme: { background: "fire.jpg" },
			},
		]);

		expect(catalog.themeOf("zeno-of-citium")).toEqual({
			background: "painted-porch.jpg",
			fontColor: "white",
		});
		expect(catalog.themeOf("logos")).toEqual({
			background: "fire.jpg",
			fontColor: "black",
		});
	});
});
