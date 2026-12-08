import { slots as englishSlots } from "../data/english/slots";
import { slots as portugueseSlots } from "../data/portuguese/slots";
import { slots as spanishSlots } from "../data/spanish/slots";
import type { Language } from "../types/types";

const getSlots = (language: Language) => {
	switch (language) {
		case "English": {
			return englishSlots;
		}
		case "Portuguese": {
			return portugueseSlots;
		}
		case "Spanish": {
			return spanishSlots;
		}
	}
};

export { getSlots };
