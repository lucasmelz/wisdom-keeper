import { describe, expect, it } from "vitest";
import { cards } from "../cards";
import { createGame, defaultRules, playerView } from "../engine";
import {
	agoraSlot,
	deck,
	discardPile,
	dropZoneAt,
	tableLayout,
	tableScale,
} from "./layout";
import { versusStrings } from "./strings";

// Where things sit on the table, as points (x across, z towards you): the
// Agora in a column at the left with the Deck beside it, the discard pile at
// the right, and the two Areas in the middle. A dragged Card lands on your
// Hand at the bottom, your Area over the rest of your half of the table, or
// the discard pile.

const view = playerView(createGame(1, defaultRules), 0);
const zones = tableLayout(view, null).zones;

const onTable = ([x, , z]: [number, number, number]): [number, number] => [
	x,
	z,
];

describe("drop zones", () => {
	it("finds your Hand at the bottom of the table", () => {
		expect(dropZoneAt([0, 7.5], zones)).toBe("hand");
		expect(dropZoneAt([-2.5, 5], zones)).toBe("hand");
		expect(dropZoneAt([-12, 6], zones)).toBe("hand");
	});

	it("finds your Area anywhere between the centre line and your Hand", () => {
		expect(dropZoneAt([0, 2], zones)).toBe("area");
		expect(dropZoneAt([1.5, 1.2], zones)).toBe("area");
		expect(dropZoneAt([0, -0.8], zones)).toBe("area");
		expect(dropZoneAt([0, 3.4], zones)).toBe("area");
		// Out at the sides of a wide window too.
		expect(dropZoneAt([-12, 2.5], zones)).toBe("area");
		expect(dropZoneAt([14, 1], zones)).toBe("area");
	});

	it("finds the discard pile at the right of the table", () => {
		expect(dropZoneAt(onTable(discardPile.position), zones)).toBe("discards");
	});

	it("finds nothing over the Computer's side of the table", () => {
		expect(dropZoneAt(onTable(agoraSlot(0).position), zones)).toBeNull();
		expect(dropZoneAt([0, -2], zones)).toBeNull();
		expect(dropZoneAt([0, -5.5], zones)).toBeNull();
		expect(dropZoneAt([0, -8.5], zones)).toBeNull();
	});
});

describe("School columns", () => {
	const view = playerView(createGame(1, defaultRules), 0);
	const columns = tableLayout(
		{
			...view,
			hand: [],
			agora: [],
			areas: [
				[
					"water-as-primordial-principle",
					"pythagoras",
					"ionian-school",
					"thales",
					"numbers",
				],
				["parmenides"],
			],
		},
		null,
	).columns;

	it("tells each column's progress towards a Complete School", () => {
		expect(
			columns.you.map(({ school, hasSchool, philosophers, of }) => ({
				school,
				hasSchool,
				philosophers,
				of,
			})),
		).toEqual([
			{ school: "ionian-school", hasSchool: true, philosophers: 1, of: 3 },
			{
				school: "pythagorean-school",
				hasSchool: false,
				philosophers: 1,
				of: 2,
			},
		]);
		expect(columns.opponent).toMatchObject([
			{ school: "eleatic-school", hasSchool: false, philosophers: 1, of: 3 },
		]);
	});

	it("puts each label under its column's last Card", () => {
		const [ionian, pythagorean] = columns.you;
		if (!ionian || !pythagorean) throw new Error("Two columns expected");
		// Three Cards in the Ionian column, two in the Pythagorean one.
		expect(ionian.label[2]).toBeGreaterThan(pythagorean.label[2]);
		expect(ionian.label[0]).toBeLessThan(pythagorean.label[0]);
	});
});

describe("a column's label", () => {
	it.each([
		["English", "Ionian School", "Ionian ◆\u00a01/3", "Ionian ◇\u00a00/3"],
		["Portuguese", "Escola Jônica", "Jônica ◆\u00a01/3", "Jônica ◇\u00a00/3"],
		["Spanish", "Escuela Jónica", "Jónica ◆\u00a01/3", "Jónica ◇\u00a00/3"],
	] as const)("reads like %s", (language, school, withSchool, without) => {
		const { columnLabel } = versusStrings[language];
		expect(columnLabel(school, true, 1, 3)).toBe(withSchool);
		expect(columnLabel(school, false, 0, 3)).toBe(without);
	});
});

describe("the table's sides", () => {
	it("stand the Agora in a column at the left, beside the Deck", () => {
		const [top, middle, bottom] = [0, 1, 2].map(
			(slot) => agoraSlot(slot).position,
		);
		expect(top?.[0]).toBe(middle?.[0]);
		expect(middle?.[0]).toBe(bottom?.[0]);
		expect(top?.[2]).toBeLessThan(middle?.[2] ?? 0);
		expect(middle?.[2]).toBeLessThan(bottom?.[2] ?? 0);
		expect(middle?.[0]).toBeLessThan(deck.position[0]);
		expect(discardPile.position[0]).toBeGreaterThan(0);
	});

	it("fit every School's column between the Deck and the discard pile", () => {
		const schools = cards
			.filter((card) => card.kind === "school")
			.map((card) => card.id);
		const crowded = { ...view, areas: [schools, schools] as typeof view.areas };
		const places = [...tableLayout(crowded, null).cards]
			.filter(([id]) => schools.includes(id))
			.map(([, place]) => place.position[0]);
		const halfCard = (5 * tableScale) / 2;
		expect(places.length).toBe(schools.length);
		expect(Math.min(...places) - halfCard).toBeGreaterThan(
			deck.position[0] + halfCard,
		);
		expect(Math.max(...places) + halfCard).toBeLessThan(
			discardPile.position[0] - halfCard,
		);
	});
});
