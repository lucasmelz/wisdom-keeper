import { type Card, cards, membersOf } from "../cards";
import type { Idea, Language, Philosopher, School } from "../types/types";
import { knownThemeOf, nameOf, namesOf, textOf } from "./historic/cardLookup";

type HistoricCard = Philosopher | School | Idea;

const toHistoricCard = (card: Card, language: Language): HistoricCard => {
	const { name, description } = textOf(card.id, language);
	const { background, fontColor } = knownThemeOf(card.id);
	const common = {
		name,
		description,
		image: card.picture,
		backgroundImage: background,
		...(fontColor && { fontColor }),
	};
	switch (card.kind) {
		case "philosopher":
			return { ...common, school: nameOf(card.school, language) };
		case "school":
			return {
				...common,
				founder: nameOf(card.founder, language),
				philosophers: namesOf(membersOf(card.id), language),
			};
		case "idea":
			return {
				...common,
				philosophers: namesOf(card.philosophers, language),
				school: nameOf(card.school, language),
			};
	}
};

const kindOrder = ["philosopher", "school", "idea"] as const;

/** Every Card as Historic mode draws it: Philosophers, then Schools, then Ideas. */
const getCards = (language: Language): HistoricCard[] =>
	kindOrder.flatMap((kind) =>
		cards
			.filter((card) => card.kind === kind)
			.map((card) => toHistoricCard(card, language)),
	);

export { getCards };
