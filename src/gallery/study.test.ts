import { describe, expect, it } from "vitest";
import { cardTexts, cards, createCatalog } from "../cards";
import { defaultRules } from "../engine/rules";
import { createStudyEntry, studyEntry, studyOrder } from "./study";

describe("studyEntry", () => {
	it("gives a Philosopher's type, School, dates, description and Combinations", () => {
		expect(studyEntry("plato", "English")).toEqual({
			id: "plato",
			name: "Plato",
			kind: "Philosopher",
			school: "Platonic School",
			dates: "born c. 428 BC",
			description:
				"Student of Socrates and teacher of Aristotle, his writings on justice, beauty, and knowledge shaped Western philosophy.",
			combinations: [
				{
					cardId: "platonic-school",
					name: "Platonic School",
					relation: "School they founded",
					points: 3,
				},
				{
					cardId: "theory-of-forms",
					name: "Theory of Forms",
					relation: "Idea they held",
					points: 3,
				},
				{
					cardId: "allegory-of-the-cave",
					name: "Allegory of the Cave",
					relation: "Idea they held",
					points: 3,
				},
			],
		});
	});

	it("scores a member with their School without the founder bonus", () => {
		expect(studyEntry("speusippus", "English").combinations[0]).toEqual({
			cardId: "platonic-school",
			name: "Platonic School",
			relation: "Their School",
			points: 2,
		});
	});

	it("lists a School's Philosophers in study order, with no School line or dates", () => {
		const entry = studyEntry("platonic-school", "English");

		expect(entry.kind).toBe("School");
		expect(entry.school).toBeUndefined();
		expect(entry.dates).toBeUndefined();
		expect(entry.combinations).toEqual([
			{ cardId: "plato", name: "Plato", relation: "Founder", points: 3 },
			{
				cardId: "speusippus",
				name: "Speusippus",
				relation: "Member",
				points: 2,
			},
			{
				cardId: "xenocrates",
				name: "Xenocrates",
				relation: "Member",
				points: 2,
			},
		]);
	});

	it("scores an Idea with each Philosopher who held it", () => {
		const entry = studyEntry("four-causes", "English");

		expect(entry.kind).toBe("Idea");
		expect(entry.school).toBe("Peripatetic School");
		expect(entry.combinations).toEqual([
			{
				cardId: "aristotle",
				name: "Aristotle",
				relation: "Held this Idea",
				points: 3,
			},
			{
				cardId: "theophrastus",
				name: "Theophrastus",
				relation: "Held this Idea",
				points: 3,
			},
		]);
	});

	it.each([
		[
			"Portuguese",
			{
				name: "Platão",
				kind: "Filósofo",
				school: "Escola Platônica",
				dates: "Nascimento: c. 428 a.C.",
			},
			"Escola que fundou",
		],
		[
			"Spanish",
			{
				name: "Platón",
				kind: "Filósofo",
				school: "Escuela Platónica",
				dates: "Nacimiento: c. 428 a. C.",
			},
			"Escuela que fundó",
		],
	] as const)("is written in %s", (language, expected, founded) => {
		const entry = studyEntry("plato", language);

		expect(entry).toMatchObject(expected);
		expect(entry.combinations[0]?.relation).toBe(founded);
	});

	it("takes Combination points from the rules config", () => {
		const entry = createStudyEntry(createCatalog(cards), cardTexts, {
			...defaultRules,
			points: { school: 4, founderBonus: 2, idea: 5 },
		});

		expect(
			entry("plato", "English").combinations.map(({ points }) => points),
		).toEqual([6, 5, 5]);
		expect(
			entry("speusippus", "English").combinations.map(({ points }) => points),
		).toEqual([4, 5]);
	});

	it("gives born–died dates and the study note when a Card has them", () => {
		const catalog = createCatalog(
			cards.map((card) =>
				card.id === "plato" ? { ...card, died: -348 } : card,
			),
		);
		const texts = {
			...cardTexts,
			English: {
				...cardTexts.English,
				plato: {
					name: "Plato",
					description: "A Philosopher.",
					studyText: "Read the Republic.",
				},
			},
		};

		const entry = createStudyEntry(
			catalog,
			texts,
			defaultRules,
		)("plato", "English");

		expect(entry.dates).toBe("c. 428 BC – c. 348 BC");
		expect(entry.studyText).toBe("Read the Republic.");
	});
});

describe("studyOrder", () => {
	it("holds every Card exactly once", () => {
		expect([...studyOrder].sort()).toEqual(cards.map((card) => card.id).sort());
	});

	it("lists each School, then its Philosophers by birth year, then its Ideas", () => {
		const pluralists = studyOrder.slice(
			studyOrder.indexOf("pluralist-school"),
			studyOrder.indexOf("socratic-school"),
		);

		expect(pluralists).toEqual([
			"pluralist-school",
			"anaxagoras",
			"leucippus",
			"democritus",
			"homoeomeria",
			"atom",
		]);
	});

	it("orders the Schools by their founder's birth year", () => {
		expect(studyOrder.filter((id) => id.endsWith("-school"))).toEqual([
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
