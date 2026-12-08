import { english } from "./text/english";
import { portuguese } from "./text/portuguese";
import { spanish } from "./text/spanish";
import type { CardTexts, Language } from "./types";

/** The text of every Card, per language. */
const cardTexts: Record<Language, CardTexts> = {
	English: english,
	Portuguese: portuguese,
	Spanish: spanish,
};

export { cardTexts };
