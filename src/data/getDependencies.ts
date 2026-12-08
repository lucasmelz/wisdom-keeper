import type { Language } from "../types/types";
import { dependencies } from "./historic/dependencies";
import { nameOf, namesOf } from "./historic/names";

/** The Cards each Card needs on the board first, keyed by Card name. */
const getDependencies = (language: Language): Record<string, string[]> =>
	Object.fromEntries(
		Object.entries(dependencies).map(([card, needs]) => [
			nameOf(card, language),
			namesOf(needs, language),
		]),
	);

export { getDependencies };
