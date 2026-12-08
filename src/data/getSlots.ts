import type { Language, Slot } from "../types/types";
import { knownThemeOf, nameOf } from "./historic/cardLookup";
import { slots } from "./historic/slots";

/** The Historic mode board slots, keyed by Card name. */
const getSlots = (language: Language): Slot[] =>
	slots.map(({ card, position, fontColor }) => {
		const theme = knownThemeOf(card);
		return {
			name: nameOf(card, language),
			position: [...position],
			backgroundImage: theme.background,
			fontColor: fontColor ?? theme.fontColor ?? "white",
		};
	});

export { getSlots };
