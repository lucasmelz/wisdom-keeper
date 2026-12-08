import { type CardId, cardTexts, themeOf } from "../../cards";
import type { Language } from "../../types/types";

// Historic mode still keys everything by a Card's name in the current
// language. These look up a shared Card's name, text and theme by id.

const textOf = (id: CardId, language: Language) => {
	const text = cardTexts[language][id];
	if (!text) throw new Error(`Card "${id}" has no text in ${language}`);
	return text;
};

const nameOf = (id: CardId, language: Language): string =>
	textOf(id, language).name;

const namesOf = (ids: CardId[], language: Language): string[] =>
	ids.map((id) => nameOf(id, language));

/** The theme of a Card that is known to exist. */
const knownThemeOf = (id: CardId) => {
	const theme = themeOf(id);
	if (!theme) throw new Error(`Card "${id}" has no theme`);
	return theme;
};

export { knownThemeOf, nameOf, namesOf, textOf };
