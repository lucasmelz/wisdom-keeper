import { connections as englishConnections } from "../data/english/connections";
import { connections as portugueseConnections } from "../data/portuguese/connections";
import { connections as spanishConnections } from "../data/spanish/connections";
import type { Language } from "../types/types";

const getConnections = (language: Language) => {
	switch (language) {
		case "English": {
			return englishConnections;
		}
		case "Portuguese": {
			return portugueseConnections;
		}
		case "Spanish": {
			return spanishConnections;
		}
	}
};

export { getConnections };
