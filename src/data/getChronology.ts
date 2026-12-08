import { chronology as englishChronology } from "../data/english/chronology";
import { chronology as portugueseChronology } from "../data/portuguese/chronology";
import { chronology as spanishChronology } from "../data/spanish/chronology";
import type { Language } from "../types/types";

const getChronology = (language: Language) => {
	switch (language) {
		case "English": {
			return englishChronology;
		}
		case "Portuguese": {
			return portugueseChronology;
		}
		case "Spanish": {
			return spanishChronology;
		}
	}
};

export { getChronology };
