import { type CardId, type Language, cardTexts } from "../cards";
import type { ScoredCombination } from "../engine";
import { versusStrings } from "./strings";

// Why a Combination scored, in words, so players learn the philosophy as
// they play: on the banner when it forms, in the history and on the ledger.

/** A Card's name in a language, or its id when it has none. */
const cardName = (id: CardId, language: Language) =>
	cardTexts[language][id]?.name ?? id;

/** Why a Combination scored, such as "Thales of Miletus founded the Ionian School". */
const reasonFor = (
	{ combination, founder }: Pick<ScoredCombination, "combination" | "founder">,
	language: Language,
): string => {
	const strings = versusStrings[language].reasons;
	const name = (id: CardId) => cardName(id, language);
	const philosopher = name(combination.philosopher);
	if (combination.kind === "idea")
		return strings.held(philosopher, name(combination.idea));
	const school = name(combination.school);
	return founder
		? strings.founded(philosopher, school)
		: strings.belongs(philosopher, school);
};

export { cardName, reasonFor };
