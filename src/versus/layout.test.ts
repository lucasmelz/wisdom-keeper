import { describe, expect, it } from "vitest";
import { createGame, defaultRules, playerView } from "../engine";
import { dropZoneAt, tableLayout } from "./layout";
import { versusStrings } from "./strings";

// Where a dragged Card can land, as points on the table (x across, z towards
// you): your Hand at the bottom, your Area above it, the discard pile at the
// right of the middle row.

const zones = tableLayout(
	playerView(createGame(1, defaultRules), 0),
	null,
).zones;

describe("drop zones", () => {
	it("finds your Hand at the bottom of the table", () => {
		expect(dropZoneAt([0, 7.5], zones)).toBe("hand");
		expect(dropZoneAt([-2.5, 6.5], zones)).toBe("hand");
	});

	it("finds your Area between the middle row and your Hand", () => {
		expect(dropZoneAt([0, 2], zones)).toBe("area");
		expect(dropZoneAt([1.5, 1.2], zones)).toBe("area");
	});

	it("finds the discard pile at the right of the middle row", () => {
		expect(dropZoneAt([5.2, -0.9], zones)).toBe("discards");
	});

	it("finds nothing over the Agora, the Deck or the Computer's side", () => {
		expect(dropZoneAt([1.06, -0.9], zones)).toBeNull();
		expect(dropZoneAt([-3.4, -0.9], zones)).toBeNull();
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
