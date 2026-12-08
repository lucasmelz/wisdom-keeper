import type { Card, CardId, Combination, Theme } from "./types";

/** Lookups over a Card list. */
const createCatalog = (cards: Card[]) => {
	const cardsById = new Map(cards.map((card) => [card.id, card]));

	/** The Card with this id, or `undefined` if there is none. */
	const getCard = (id: CardId): Card | undefined => cardsById.get(id);

	/** The Philosophers of a School, in Card list order. */
	const membersOf = (schoolId: CardId): CardId[] =>
		cards
			.filter((card) => card.kind === "philosopher" && card.school === schoolId)
			.map((card) => card.id);

	/** The Ideas a Philosopher held, in Card list order. */
	const ideasOf = (philosopherId: CardId): CardId[] =>
		cards
			.filter(
				(card) =>
					card.kind === "idea" && card.philosophers.includes(philosopherId),
			)
			.map((card) => card.id);

	/** Every Combination a Card takes part in. */
	const combinationsOf = (id: CardId): Combination[] => {
		const card = getCard(id);
		switch (card?.kind) {
			case "philosopher":
				return [
					{ kind: "school", philosopher: id, school: card.school },
					...ideasOf(id).map(
						(idea): Combination => ({ kind: "idea", philosopher: id, idea }),
					),
				];
			case "school":
				return membersOf(id).map((philosopher) => ({
					kind: "school",
					philosopher,
					school: id,
				}));
			case "idea":
				return card.philosophers.map((philosopher) => ({
					kind: "idea",
					philosopher,
					idea: id,
				}));
			default:
				return [];
		}
	};

	/**
	 * How a Card is drawn: its School's theme, with any part the Card sets
	 * itself taking precedence. `undefined` if the Card or its School is unknown.
	 */
	const themeOf = (id: CardId): Theme | undefined => {
		const card = getCard(id);
		if (!card) return undefined;
		if (card.kind === "school") return card.theme;
		const school = getCard(card.school);
		if (school?.kind !== "school") return undefined;
		return { ...school.theme, ...card.theme };
	};

	return { cards, getCard, membersOf, ideasOf, combinationsOf, themeOf };
};

type Catalog = ReturnType<typeof createCatalog>;

export { createCatalog };
export type { Catalog };
