// Shared Card data for every mode: one language-independent Card list, the
// text of each Card in every language, and lookups over them.
import { cards } from "./cards";
import { createCatalog } from "./catalog";

const { getCard, membersOf, ideasOf, combinationsOf, themeOf } =
	createCatalog(cards);

export { createCatalog } from "./catalog";
export type { Catalog } from "./catalog";
export { findDataProblems } from "./integrity";
export { cardTexts } from "./texts";
export { cards, combinationsOf, getCard, ideasOf, membersOf, themeOf };
export type * from "./types";
