import {
	type CardId,
	type CardKind,
	type Language,
	cardTexts,
	getCard,
} from "../cards";
import { galleryStrings } from "./strings";
import { studyEntry, studyOrder } from "./study";

// Browsing the Gallery: which Cards the filters show, the School chapters
// they fall into, and the short labels under each Card.

/** The Gallery's filters: a Card type and a School, either may be "all". */
type GalleryFilter = {
	kind: CardKind | "all";
	school: CardId | "all";
};

const allCards: GalleryFilter = { kind: "all", school: "all" };

const kindOf = (id: CardId) => getCard(id)?.kind;
const schoolOf = (id: CardId) => {
	const card = getCard(id);
	return card?.kind === "school" ? card.id : card?.school;
};

const shows = ({ kind, school }: GalleryFilter, id: CardId) =>
	(kind === "all" || kindOf(id) === kind) &&
	(school === "all" || schoolOf(id) === school);

/** The Cards the filters show, in study order. */
const shownCards = (filter: GalleryFilter): CardId[] =>
	studyOrder.filter((id) => shows(filter, id));

/** How many Cards there are of each type, and in all. */
const kindCounts: Record<GalleryFilter["kind"], number> = {
	all: studyOrder.length,
	philosopher: studyOrder.filter((id) => kindOf(id) === "philosopher").length,
	school: studyOrder.filter((id) => kindOf(id) === "school").length,
	idea: studyOrder.filter((id) => kindOf(id) === "idea").length,
};

/** Every School, in study order. */
const schools: readonly CardId[] = studyOrder.filter(
	(id) => kindOf(id) === "school",
);

const numerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/** One School's part of the grid. */
type Chapter = {
	school: CardId;
	/** The School's place in study order, such as "IV". */
	numeral: string;
	/** The School's Cards the filters show, in study order. */
	cards: CardId[];
	/** How many Philosophers and Ideas the School has, whatever the filters. */
	philosophers: number;
	ideas: number;
};

/** The grid's chapters, one per School with Cards to show. */
const chaptersOf = (filter: GalleryFilter): Chapter[] =>
	schools
		.map((school, index) => {
			const members = studyOrder.filter((id) => schoolOf(id) === school);
			return {
				school,
				numeral: numerals[index] ?? String(index + 1),
				cards: members.filter((id) => shows(filter, id)),
				philosophers: members.filter((id) => kindOf(id) === "philosopher")
					.length,
				ideas: members.filter((id) => kindOf(id) === "idea").length,
			};
		})
		.filter((chapter) => chapter.cards.length > 0);

/**
 * The short line under a Card on the grid: its type and its dates, the
 * Philosophers who held it, or its founder.
 */
const cardMeta = (id: CardId, language: Language): string => {
	const card = getCard(id);
	const entry = studyEntry(id, language);
	const nameOf = (other: CardId) => cardTexts[language][other]?.name ?? "";
	const strings = galleryStrings[language];
	const detail =
		card?.kind === "idea"
			? card.philosophers.map(nameOf).join(", ")
			: card?.kind === "school"
				? strings.foundedBy(nameOf(card.founder))
				: entry.dates;
	return detail ? `${entry.kind} · ${detail}` : entry.kind;
};

/** Names what the filters show, such as "Philosophers" or "Ionian School". */
const filterLabel = (
	{ kind, school }: GalleryFilter,
	language: Language,
): string => {
	const strings = galleryStrings[language];
	const kindLabel = kind === "all" ? strings.all : strings.kindsPlural[kind];
	if (school === "all") return kindLabel;
	const schoolName = cardTexts[language][school]?.name ?? "";
	return kind === "all" ? schoolName : `${schoolName} · ${kindLabel}`;
};

export {
	allCards,
	cardMeta,
	chaptersOf,
	filterLabel,
	kindCounts,
	schoolOf,
	schools,
	shownCards,
};
export type { Chapter, GalleryFilter };
