// Shared Card data: language-independent facts kept apart from the text
// shown in each language. Pure TypeScript, so every mode can use it.

type Language = "Portuguese" | "Spanish" | "English";

/** A unique kebab-case id, such as `"plato"` or `"theory-of-forms"`. */
type CardId = string;

type CardKind = "philosopher" | "school" | "idea";

/** How a Card is drawn. Set on a School and inherited by its Cards. */
type Theme = {
	/** Background picture. */
	background: string;
	/** Text colour; the Card component draws white when it's missing. */
	fontColor?: string;
};

type CardFacts = {
	id: CardId;
	picture: string;
};

type PhilosopherCard = CardFacts & {
	kind: "philosopher";
	school: CardId;
	/** Birth year, negative for BC. */
	born?: number;
	/** Year of death, negative for BC. */
	died?: number;
	/** Overrides parts of the School's theme. */
	theme?: Partial<Theme>;
};

type SchoolCard = CardFacts & {
	kind: "school";
	founder: CardId;
	theme: Theme;
};

type IdeaCard = CardFacts & {
	kind: "idea";
	philosophers: CardId[];
	school: CardId;
	/** Overrides parts of the School's theme. */
	theme?: Partial<Theme>;
};

type Card = PhilosopherCard | SchoolCard | IdeaCard;

type CardText = {
	name: string;
	description: string;
	studyText?: string;
};

/** The text of every Card in one language, keyed by Card id. */
type CardTexts = Record<CardId, CardText>;

/**
 * A Philosopher played together with their School or with one of their Ideas.
 */
type Combination =
	| { kind: "school"; philosopher: CardId; school: CardId }
	| { kind: "idea"; philosopher: CardId; idea: CardId };

export type {
	Card,
	CardId,
	CardKind,
	CardText,
	CardTexts,
	Combination,
	IdeaCard,
	Language,
	PhilosopherCard,
	SchoolCard,
	Theme,
};
