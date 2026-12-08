import type { Idea, Language, Philosopher, School } from "../types/types";
import {
	ideas as ideasEnglish,
	philosophers as philosophersEnglish,
	schools as schoolsEnglish,
} from "./english/cards";
import {
	ideas as ideasPortuguese,
	philosophers as philosophersPortuguese,
	schools as schoolsPortuguese,
} from "./portuguese/cards";
import {
	ideas as ideasSpanish,
	philosophers as philosophersSpanish,
	schools as schoolsSpanish,
} from "./spanish/cards";

const getCards = (language: Language): (Philosopher | School | Idea)[] => {
	switch (language) {
		case "English": {
			return [...philosophersEnglish, ...schoolsEnglish, ...ideasEnglish];
		}
		case "Spanish": {
			return [...philosophersSpanish, ...schoolsSpanish, ...ideasSpanish];
		}
		case "Portuguese": {
			return [
				...philosophersPortuguese,
				...schoolsPortuguese,
				...ideasPortuguese,
			];
		}
	}
};

export { getCards };
