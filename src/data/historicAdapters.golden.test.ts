import { describe, expect, it } from "vitest";
import type { Language } from "../types/types";
import { getCards } from "./getCards";
import { getChronology } from "./getChronology";
import { getConnections } from "./getConnections";
import { getDependencies } from "./getDependencies";
import { getSlots } from "./getSlots";

// Golden test for the Historic mode getters. The snapshots were recorded from
// the per-language, name-keyed data files before they were replaced by the
// shared Card list, so Historic mode must keep returning exactly this.
//
// Two differences that Historic mode can't observe are ignored:
// - The order of `getCards`: `createNewDeck` shuffles it straight away.
// - A missing `fontColor` on a Card and `fontColor: "white"`: the Card
//   component draws white text when none is given.
// Do not update these snapshots to make a change pass.

const languages: Language[] = ["English", "Portuguese", "Spanish"];

type CardLike = { name: string; fontColor?: string };

const asDrawn = (cards: CardLike[]) =>
	cards
		.map((card) => ({ ...card, fontColor: card.fontColor ?? "white" }))
		.sort((a, b) => a.name.localeCompare(b.name));

describe.each(languages)("Historic getters in %s", (language) => {
	it("getCards", () => {
		expect(asDrawn(getCards(language))).toMatchSnapshot();
	});

	it("getSlots", () => {
		expect(getSlots(language)).toMatchSnapshot();
	});

	it("getConnections", () => {
		expect(getConnections(language)).toMatchSnapshot();
	});

	it("getDependencies", () => {
		expect(getDependencies(language)).toMatchSnapshot();
	});

	it("getChronology", () => {
		expect(getChronology(language)).toMatchSnapshot();
	});
});
