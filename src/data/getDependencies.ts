import type { Language } from "../types/types";
import { dependencies as englishDependencies } from "./english/dependencies";
import { dependencies as portugueseDependencies } from "./portuguese/dependencies";
import { dependencies as spanishDependencies } from "./spanish/dependencies";

const getDependencies = (language: Language) => {
	switch (language) {
		case "English": {
			return englishDependencies;
		}
		case "Portuguese": {
			return portugueseDependencies;
		}
		case "Spanish": {
			return spanishDependencies;
		}
	}
};

export { getDependencies };
