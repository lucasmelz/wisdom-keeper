import { describe, expect, it } from "vitest";
import { cards } from "../../cards";
import { chronology } from "./chronology";

// The Historic timeline asks for each Philosopher by their birth year, which
// the shared Cards also hold. This keeps the two from drifting apart.
describe("Historic chronology", () => {
	it("lists every Philosopher once, in the year they were born", () => {
		const fromChronology = Object.entries(chronology)
			.flatMap(([year, ids]) => ids.map((id) => [id, -Number(year)]))
			.sort(([a], [b]) => String(a).localeCompare(String(b)));
		const fromCards = cards
			.flatMap((card) =>
				card.kind === "philosopher" ? [[card.id, card.born]] : [],
			)
			.sort(([a], [b]) => String(a).localeCompare(String(b)));

		expect(fromChronology).toEqual(fromCards);
	});
});
