import type { Language } from "../types/types";
import { chronology } from "./historic/chronology";
import { namesOf } from "./historic/names";

/** The Philosophers due on the board in each year (BC), by Card name. */
const getChronology = (language: Language): Record<number, string[]> =>
	Object.fromEntries(
		Object.entries(chronology).map(([year, philosophers]) => [
			year,
			namesOf(philosophers, language),
		]),
	);

export { getChronology };
