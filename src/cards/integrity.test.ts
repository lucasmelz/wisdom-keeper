import { describe, expect, it } from "vitest";
import { cardTexts, cards, findDataProblems } from "./index";
import type { Card, CardTexts, Language } from "./types";

// A small, valid data set. Each test breaks one thing in it.
const stoa = (): Card[] => [
	{
		id: "stoa",
		kind: "school",
		picture: "stoa.jpg",
		founder: "zeno-of-citium",
		theme: { background: "painted-porch.jpg" },
	},
	{
		id: "zeno-of-citium",
		kind: "philosopher",
		picture: "zeno.jpg",
		school: "stoa",
	},
	{
		id: "cleanthes",
		kind: "philosopher",
		picture: "cleanthes.jpg",
		school: "stoa",
	},
	{
		id: "logos",
		kind: "idea",
		picture: "logos.jpg",
		philosophers: ["zeno-of-citium", "cleanthes"],
		school: "stoa",
	},
];

const textFor = (cards: Card[]): CardTexts =>
	Object.fromEntries(
		cards.map((card) => [card.id, { name: card.id, description: "…" }]),
	);

const textsFor = (cards: Card[]): Record<Language, CardTexts> => ({
	English: textFor(cards),
	Portuguese: textFor(cards),
	Spanish: textFor(cards),
});

describe("findDataProblems", () => {
	it("finds none in the shipped Cards", () => {
		expect(findDataProblems(cards, cardTexts)).toEqual([]);
	});

	it("finds none in a valid data set", () => {
		expect(findDataProblems(stoa(), textsFor(stoa()))).toEqual([]);
	});

	it("reports a reference that doesn't resolve", () => {
		const data = stoa().map((card) =>
			card.id === "logos" ? { ...card, philosophers: ["chrysippus"] } : card,
		);

		expect(findDataProblems(data, textsFor(data))).toContain(
			'"logos" refers to "chrysippus", which is not a Philosopher',
		);
	});

	it("reports a reference to a Card of the wrong kind", () => {
		const data = stoa().map((card) =>
			card.id === "cleanthes" ? { ...card, school: "logos" } : card,
		);

		expect(findDataProblems(data, textsFor(data))).toContain(
			'"cleanthes" refers to "logos", which is not a School',
		);
	});

	it("reports a founder who isn't a member of their School", () => {
		const data: Card[] = [
			...stoa().map((card) =>
				card.id === "stoa" ? { ...card, founder: "epicurus" } : card,
			),
			{
				id: "garden",
				kind: "school",
				picture: "garden.jpg",
				founder: "epicurus",
				theme: { background: "garden.jpg" },
			},
			{
				id: "epicurus",
				kind: "philosopher",
				picture: "epicurus.jpg",
				school: "garden",
			},
		];

		expect(findDataProblems(data, textsFor(data))).toEqual([
			'"stoa" was founded by "epicurus", who is not one of its members',
		]);
	});

	it("reports an Idea whose School none of its Philosophers belong to", () => {
		const data: Card[] = [
			...stoa(),
			{
				id: "garden",
				kind: "school",
				picture: "garden.jpg",
				founder: "epicurus",
				theme: { background: "garden.jpg" },
			},
			{
				id: "epicurus",
				kind: "philosopher",
				picture: "epicurus.jpg",
				school: "garden",
			},
			{
				id: "ataraxia",
				kind: "idea",
				picture: "ataraxia.jpg",
				philosophers: ["epicurus"],
				school: "stoa",
			},
		];

		expect(findDataProblems(data, textsFor(data))).toEqual([
			'"ataraxia" belongs to "stoa", but none of its Philosophers do',
		]);
	});

	it("reports a duplicated id", () => {
		const data: Card[] = [
			...stoa(),
			{
				id: "logos",
				kind: "idea",
				picture: "logos-again.jpg",
				philosophers: ["cleanthes"],
				school: "stoa",
			},
		];

		expect(findDataProblems(data, textsFor(data))).toEqual([
			'"logos" is the id of more than one Card',
		]);
	});

	it("reports an id that isn't kebab-case", () => {
		const data = stoa().map((card) =>
			card.id === "logos" ? { ...card, id: "Logos" } : card,
		);

		expect(findDataProblems(data, textsFor(data))).toEqual([
			'"Logos" is not a kebab-case id',
		]);
	});

	it("reports a language missing a Card's text", () => {
		const texts = textsFor(stoa());
		const { cleanthes: _, ...portuguese } = texts.Portuguese;

		expect(
			findDataProblems(stoa(), { ...texts, Portuguese: portuguese }),
		).toEqual(['"cleanthes" has no text in Portuguese']);
	});

	it("accepts an Idea whose School only some of its Philosophers belong to", () => {
		const data: Card[] = [
			...stoa(),
			{
				id: "garden",
				kind: "school",
				picture: "garden.jpg",
				founder: "epicurus",
				theme: { background: "garden.jpg" },
			},
			{
				id: "epicurus",
				kind: "philosopher",
				picture: "epicurus.jpg",
				school: "garden",
			},
			{
				id: "happiness",
				kind: "idea",
				picture: "happiness.jpg",
				philosophers: ["epicurus", "zeno-of-citium"],
				school: "stoa",
			},
		];

		expect(findDataProblems(data, textsFor(data))).toEqual([]);
	});
});
