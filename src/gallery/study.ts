import {
	type Card,
	type CardId,
	type CardTexts,
	type Catalog,
	type Combination,
	type Language,
	cardTexts,
	cards,
	createCatalog,
} from "../cards";
import {
	type RulesConfig,
	combinationPoints,
	defaultRules,
	isFounder,
} from "../engine/rules";
import { type GalleryStrings, galleryStrings } from "./strings";

// The Gallery as study material: the order Cards are browsed in, and what
// the sidebar says about each Card.

/** A Philosopher's birth year; one that isn't known sorts after all others. */
const bornOf = (card: Card | undefined) =>
	(card?.kind === "philosopher" ? card.born : undefined) ??
	Number.MAX_SAFE_INTEGER;

/**
 * Every Card in study order: each School, then its Philosophers by birth
 * year, then its Ideas, with Schools ordered by their founder's birth year.
 */
const createStudyOrder = ({
	cards,
	getCard,
}: Pick<Catalog, "cards" | "getCard">): CardId[] => {
	const schools = cards
		.filter((card) => card.kind === "school")
		.sort((a, b) => bornOf(getCard(a.founder)) - bornOf(getCard(b.founder)));
	return schools.flatMap((school) => [
		school.id,
		...cards
			.filter(
				(card) => card.kind === "philosopher" && card.school === school.id,
			)
			.sort((a, b) => bornOf(a) - bornOf(b))
			.map((card) => card.id),
		...cards
			.filter((card) => card.kind === "idea" && card.school === school.id)
			.map((card) => card.id),
	]);
};

/** One Combination of the studied Card, seen from that Card. */
type StudyCombination = {
	/** The other Card of the Combination. */
	cardId: CardId;
	name: string;
	/** How the other Card relates to the studied one, such as "Founder". */
	relation: string;
	/** What the Combination scores in Versus mode. */
	points: number;
};

/** What the Gallery sidebar says about a Card, in one language. */
type StudyEntry = {
	id: CardId;
	name: string;
	/** The Card type, such as "Philosopher". */
	kind: string;
	/** The name of the Card's School; missing for a School. */
	school?: string;
	/** Such as "born c. 428 BC"; missing when the Card has no dates. */
	dates?: string;
	description: string;
	studyText?: string;
	combinations: StudyCombination[];
};

const datesOf = (card: Card, strings: GalleryStrings): string | undefined => {
	if (card.kind !== "philosopher") return undefined;
	const { born, died } = card;
	if (born !== undefined && died !== undefined) {
		return `${strings.year(born)} – ${strings.year(died)}`;
	}
	if (born !== undefined) return strings.born(strings.year(born));
	if (died !== undefined) return strings.died(strings.year(died));
	return undefined;
};

/** The other Card of a Combination, and how it relates to the studied one. */
const otherSide = (
	studied: Card,
	combination: Combination,
	catalog: Pick<Catalog, "getCard">,
	{ relations }: GalleryStrings,
): { cardId: CardId; relation: string } => {
	if (studied.kind === "philosopher") {
		if (combination.kind === "idea") {
			return { cardId: combination.idea, relation: relations.ideaTheyHeld };
		}
		return {
			cardId: combination.school,
			relation: isFounder(combination.school, studied.id, catalog)
				? relations.schoolTheyFounded
				: relations.theirSchool,
		};
	}
	if (studied.kind === "school") {
		return {
			cardId: combination.philosopher,
			relation:
				studied.founder === combination.philosopher
					? relations.founder
					: relations.member,
		};
	}
	return { cardId: combination.philosopher, relation: relations.heldThisIdea };
};

/** Turns a Card id and a language into what the Gallery sidebar says. */
const createStudyEntry = (
	catalog: Catalog,
	texts: Record<Language, CardTexts>,
	rules: RulesConfig,
) => {
	const order = createStudyOrder(catalog);
	const rank = (id: CardId) => order.indexOf(id);

	return (id: CardId, language: Language): StudyEntry => {
		const card = catalog.getCard(id);
		const text = texts[language][id];
		if (!card || !text) {
			throw new Error(`Card "${id}" can't be studied in ${language}`);
		}
		const strings = galleryStrings[language];
		const nameOf = (otherId: CardId) => texts[language][otherId]?.name ?? "";
		const school = card.kind === "school" ? undefined : nameOf(card.school);
		const dates = datesOf(card, strings);

		return {
			id,
			name: text.name,
			kind: strings.kinds[card.kind],
			...(school !== undefined ? { school } : {}),
			...(dates !== undefined ? { dates } : {}),
			description: text.description,
			...(text.studyText ? { studyText: text.studyText } : {}),
			combinations: catalog
				.combinationsOf(id)
				.map((combination) => {
					const { cardId, relation } = otherSide(
						card,
						combination,
						catalog,
						strings,
					);
					return {
						cardId,
						name: nameOf(cardId),
						relation,
						points: combinationPoints(combination, catalog, rules),
					};
				})
				.sort((a, b) => rank(a.cardId) - rank(b.cardId)),
		};
	};
};

const catalog = createCatalog(cards);

/** Every shared Card in study order. */
const studyOrder: readonly CardId[] = createStudyOrder(catalog);

/** What the Gallery sidebar says about a shared Card in a language. */
const studyEntry = createStudyEntry(catalog, cardTexts, defaultRules);

export { createStudyEntry, createStudyOrder, studyEntry, studyOrder };
export type { StudyCombination, StudyEntry };
