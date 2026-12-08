import type { Card, CardId, CardKind, CardTexts, Language } from "./types";

const kebabCase = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const kindNames: Record<CardKind, string> = {
	philosopher: "Philosopher",
	school: "School",
	idea: "Idea",
};

/**
 * Everything wrong with a Card list and its texts, one sentence per problem.
 * An empty list means the data is sound.
 */
const findDataProblems = (
	cards: Card[],
	texts: Record<Language, CardTexts>,
): string[] => {
	const problems: string[] = [];
	const cardsById = new Map(cards.map((card) => [card.id, card]));

	const checkReference = (from: Card, to: CardId, kind: CardKind) => {
		if (cardsById.get(to)?.kind !== kind) {
			problems.push(
				`"${from.id}" refers to "${to}", which is not a ${kindNames[kind]}`,
			);
		}
	};

	const seen = new Set<CardId>();
	for (const card of cards) {
		if (!kebabCase.test(card.id)) {
			problems.push(`"${card.id}" is not a kebab-case id`);
		}
		if (seen.has(card.id)) {
			problems.push(`"${card.id}" is the id of more than one Card`);
		}
		seen.add(card.id);
	}

	for (const card of cards) {
		switch (card.kind) {
			case "philosopher":
				checkReference(card, card.school, "school");
				break;
			case "school": {
				checkReference(card, card.founder, "philosopher");
				const founder = cardsById.get(card.founder);
				if (founder?.kind === "philosopher" && founder.school !== card.id) {
					problems.push(
						`"${card.id}" was founded by "${card.founder}", who is not one of its members`,
					);
				}
				break;
			}
			case "idea": {
				checkReference(card, card.school, "school");
				for (const philosopher of card.philosophers) {
					checkReference(card, philosopher, "philosopher");
				}
				const sharesSchool = card.philosophers.some((id) => {
					const philosopher = cardsById.get(id);
					return (
						philosopher?.kind === "philosopher" &&
						philosopher.school === card.school
					);
				});
				if (!sharesSchool) {
					problems.push(
						`"${card.id}" belongs to "${card.school}", but none of its Philosophers do`,
					);
				}
				break;
			}
		}
	}

	for (const [language, text] of Object.entries(texts)) {
		for (const card of cards) {
			if (!Object.hasOwn(text, card.id)) {
				problems.push(`"${card.id}" has no text in ${language}`);
			}
		}
	}

	return problems;
};

export { findDataProblems };
