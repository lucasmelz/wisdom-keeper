import {
	type CardId,
	type CardTexts,
	type Catalog,
	type Language,
	cardTexts,
	getCard,
	themeOf,
} from "../cards";

/** What the Card component draws: a Card's text, picture and theme. */
type CardDisplay = {
	title: string;
	description: string;
	image: string;
	background: string;
	/** Missing when the Card's theme sets none; the Card component draws white. */
	fontColor?: string;
};

/** Turns a Card id and a language into what the Card component draws. */
const createCardDisplay =
	(
		catalog: Pick<Catalog, "getCard" | "themeOf">,
		texts: Record<Language, CardTexts>,
	) =>
	(id: CardId, language: Language): CardDisplay => {
		const card = catalog.getCard(id);
		const text = texts[language][id];
		const theme = catalog.themeOf(id);
		if (!card || !text || !theme) {
			throw new Error(`Card "${id}" can't be drawn in ${language}`);
		}
		return {
			title: text.name,
			description: text.description,
			image: card.picture,
			background: theme.background,
			...(theme.fontColor ? { fontColor: theme.fontColor } : {}),
		};
	};

/** What the Card component draws for a shared Card in a language. */
const cardDisplay = createCardDisplay({ getCard, themeOf }, cardTexts);

export { cardDisplay, createCardDisplay };
export type { CardDisplay };
