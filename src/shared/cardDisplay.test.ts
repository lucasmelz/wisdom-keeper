import { describe, expect, it } from "vitest";
import { type CardTexts, createCatalog } from "../cards";
import { cardDisplay, createCardDisplay } from "./cardDisplay";

describe("cardDisplay", () => {
	it("draws a Philosopher with their text and their School's theme", () => {
		expect(cardDisplay("parmenides", "English")).toEqual({
			title: "Parmenides of Elea",
			description:
				"The first to write a text in the form of a philosophical proof. For Parmenides, all reality is one.",
			image: "assets/figures/philosophers/parmenides.png",
			background: "assets/backgrounds/eleaticsBackground.jpg",
			fontColor: "black",
		});
	});

	it("draws a School in Portuguese, leaving the font colour to the Card component when its theme sets none", () => {
		expect(cardDisplay("pythagorean-school", "Portuguese")).toEqual({
			title: "Escola Pitagórica",
			description:
				"Acreditavam numa harmonia universal revelável através da matemática.",
			image: "assets/figures/schools/pythagoreanSchool.jpg",
			background: "assets/backgrounds/pythagoreanBackground.jpg",
		});
	});

	it("draws an Idea in Spanish with its School's theme", () => {
		expect(cardDisplay("golden-mean", "Spanish")).toEqual({
			title: "Justo Medio",
			description:
				"La virtud está en el equilibrio entre extremos de exceso y deficiencia.",
			image: "assets/figures/ideas/goldenMean.jpeg",
			background: "assets/backgrounds/aristotelicBackground.jpg",
			fontColor: "black",
		});
	});

	it("throws for an unknown Card", () => {
		expect(() => cardDisplay("nobody", "English")).toThrow(
			'Card "nobody" can\'t be drawn in English',
		);
	});
});

describe("createCardDisplay", () => {
	const stoa = createCatalog([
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
	const text: CardTexts = {
		stoa: { name: "Stoa", description: "The painted porch." },
		"zeno-of-citium": { name: "Zeno of Citium", description: "Founder." },
		logos: { name: "Logos", description: "Reason in all things." },
	};
	const display = createCardDisplay(stoa, {
		English: text,
		Portuguese: text,
		Spanish: text,
	});

	it("lets a Philosopher override their School's font colour", () => {
		expect(display("zeno-of-citium", "English")).toEqual({
			title: "Zeno of Citium",
			description: "Founder.",
			image: "zeno.jpg",
			background: "painted-porch.jpg",
			fontColor: "white",
		});
	});

	it("lets an Idea override its School's background", () => {
		expect(display("logos", "English")).toEqual({
			title: "Logos",
			description: "Reason in all things.",
			image: "logos.jpg",
			background: "fire.jpg",
			fontColor: "black",
		});
	});

	it("throws for a Card with no text in the language", () => {
		const untranslated = createCardDisplay(stoa, {
			English: text,
			Portuguese: {},
			Spanish: text,
		});
		expect(() => untranslated("logos", "Portuguese")).toThrow(
			'Card "logos" can\'t be drawn in Portuguese',
		);
	});
});
