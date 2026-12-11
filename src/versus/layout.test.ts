import { describe, expect, it } from "vitest";
import { createGame, defaultRules, playerView } from "../engine";
import { dropZoneAt, tableLayout } from "./layout";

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
