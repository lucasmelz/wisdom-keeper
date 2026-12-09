import type { CardKind, Language } from "../cards";

// Text of the Gallery. One dictionary per language, so a missing translation
// is a type error.

type GalleryStrings = {
	kinds: Record<CardKind, string>;
	/** The type filters, such as "Philosophers". */
	kindsPlural: Record<CardKind, string>;
	all: string;
	/** A School's founder, under its Card on the grid. */
	foundedBy: (name: string) => string;
	/** How the other Card of a Combination relates to the one being studied. */
	relations: {
		schoolTheyFounded: string;
		theirSchool: string;
		ideaTheyHeld: string;
		founder: string;
		member: string;
		heldThisIdea: string;
	};
	/** A signed year (BC negative), such as "c. 428 BC". */
	year: (year: number) => string;
	born: (year: string) => string;
	died: (year: string) => string;
	combinationsHeading: string;
	/** Versus points, such as "+3 points". */
	points: (points: number) => string;
	studyNote: string;
	gridLabel: string;
	/** Name of the Card type filter. */
	typeFilter: string;
	schoolsFilter: string;
	allSchools: string;
	/** How many Cards the filters show, such as "49 cards · study order". */
	shownCount: (count: number) => string;
	/** A chapter's size, such as "10 cards". */
	cardCount: (count: number) => string;
	philosopherCount: (count: number) => string;
	ideaCount: (count: number) => string;
	/** Where a Card sits in what the filters show, such as "1 of 10". */
	placeOf: (place: number, count: number) => string;
	/** Names the Cards the inspector steps through, such as "Browse Philosophers". */
	browse: (filter: string) => string;
	close: string;
	previous: string;
	next: string;
	/** The Card that Previous or Next leads to, such as "Next: Plato". */
	stepTo: (step: string, name: string) => string;
	copyLink: string;
	share: string;
	linkCopied: string;
	inspectorHint: string;
	/** Names the inspected Card's 3D view, the side it shows, and how to turn it. */
	cardView: (name: string, back: boolean) => string;
};

const galleryStrings: Record<Language, GalleryStrings> = {
	English: {
		kinds: { philosopher: "Philosopher", school: "School", idea: "Idea" },
		kindsPlural: {
			philosopher: "Philosophers",
			school: "Schools",
			idea: "Ideas",
		},
		all: "All",
		foundedBy: (name) => `founded by ${name}`,
		relations: {
			schoolTheyFounded: "School they founded",
			theirSchool: "Their School",
			ideaTheyHeld: "Idea they held",
			founder: "Founder",
			member: "Member",
			heldThisIdea: "Held this Idea",
		},
		year: (year) => (year < 0 ? `c. ${-year} BC` : `c. AD ${year}`),
		born: (year) => `born ${year}`,
		died: (year) => `died ${year}`,
		combinationsHeading: "Combinations",
		points: (points) => `+${points} ${points === 1 ? "point" : "points"}`,
		studyNote: "Study note",
		gridLabel: "Every Card, in study order",
		typeFilter: "Card type",
		schoolsFilter: "Schools",
		allSchools: "All Schools",
		shownCount: (count) =>
			`${count} ${count === 1 ? "Card" : "Cards"} · study order`,
		cardCount: (count) => `${count} ${count === 1 ? "Card" : "Cards"}`,
		philosopherCount: (count) =>
			`${count} ${count === 1 ? "Philosopher" : "Philosophers"}`,
		ideaCount: (count) => `${count} ${count === 1 ? "Idea" : "Ideas"}`,
		placeOf: (place, count) => `${place} of ${count}`,
		browse: (filter) => `Browse: ${filter}`,
		stepTo: (step, name) => `${step}: ${name}`,
		copyLink: "Copy link",
		share: "Share a link to this Card",
		linkCopied: "Link copied",
		close: "Close",
		previous: "Previous",
		next: "Next",
		inspectorHint: "Drag to rotate · tap to flip",
		cardView: (name, back) =>
			`${name}: ${back ? "back" : "front"} of the Card. Drag or use the arrow keys to turn it.`,
	},
	Portuguese: {
		kinds: { philosopher: "Filósofo", school: "Escola", idea: "Ideia" },
		kindsPlural: {
			philosopher: "Filósofos",
			school: "Escolas",
			idea: "Ideias",
		},
		all: "Todas",
		foundedBy: (name) => `fundada por ${name}`,
		relations: {
			schoolTheyFounded: "Escola que fundou",
			theirSchool: "Sua Escola",
			ideaTheyHeld: "Ideia que defendeu",
			founder: "Fundador",
			member: "Membro",
			heldThisIdea: "Defendeu esta Ideia",
		},
		year: (year) => (year < 0 ? `c. ${-year} a.C.` : `c. ${year} d.C.`),
		born: (year) => `Nascimento: ${year}`,
		died: (year) => `Morte: ${year}`,
		combinationsHeading: "Combinações",
		points: (points) => `+${points} ${points === 1 ? "ponto" : "pontos"}`,
		studyNote: "Nota de estudo",
		gridLabel: "Todas as Cartas, em ordem de estudo",
		typeFilter: "Tipo de Carta",
		schoolsFilter: "Escolas",
		allSchools: "Todas as Escolas",
		shownCount: (count) =>
			`${count} ${count === 1 ? "Carta" : "Cartas"} · ordem de estudo`,
		cardCount: (count) => `${count} ${count === 1 ? "Carta" : "Cartas"}`,
		philosopherCount: (count) =>
			`${count} ${count === 1 ? "Filósofo" : "Filósofos"}`,
		ideaCount: (count) => `${count} ${count === 1 ? "Ideia" : "Ideias"}`,
		placeOf: (place, count) => `${place} de ${count}`,
		browse: (filter) => `Navegar: ${filter}`,
		stepTo: (step, name) => `${step}: ${name}`,
		copyLink: "Copiar link",
		share: "Compartilhar um link para esta Carta",
		linkCopied: "Link copiado",
		close: "Fechar",
		previous: "Anterior",
		next: "Próxima",
		inspectorHint: "Arraste para girar · toque para virar",
		cardView: (name, back) =>
			`${name}: ${back ? "verso" : "frente"} da Carta. Arraste ou use as setas para girá-la.`,
	},
	Spanish: {
		kinds: { philosopher: "Filósofo", school: "Escuela", idea: "Idea" },
		kindsPlural: {
			philosopher: "Filósofos",
			school: "Escuelas",
			idea: "Ideas",
		},
		all: "Todas",
		foundedBy: (name) => `fundada por ${name}`,
		relations: {
			schoolTheyFounded: "Escuela que fundó",
			theirSchool: "Su Escuela",
			ideaTheyHeld: "Idea que sostuvo",
			founder: "Fundador",
			member: "Miembro",
			heldThisIdea: "Sostuvo esta Idea",
		},
		year: (year) => (year < 0 ? `c. ${-year} a. C.` : `c. ${year} d. C.`),
		born: (year) => `Nacimiento: ${year}`,
		died: (year) => `Muerte: ${year}`,
		combinationsHeading: "Combinaciones",
		points: (points) => `+${points} ${points === 1 ? "punto" : "puntos"}`,
		studyNote: "Nota de estudio",
		gridLabel: "Todas las Cartas, en orden de estudio",
		typeFilter: "Tipo de Carta",
		schoolsFilter: "Escuelas",
		allSchools: "Todas las Escuelas",
		shownCount: (count) =>
			`${count} ${count === 1 ? "Carta" : "Cartas"} · orden de estudio`,
		cardCount: (count) => `${count} ${count === 1 ? "Carta" : "Cartas"}`,
		philosopherCount: (count) =>
			`${count} ${count === 1 ? "Filósofo" : "Filósofos"}`,
		ideaCount: (count) => `${count} ${count === 1 ? "Idea" : "Ideas"}`,
		placeOf: (place, count) => `${place} de ${count}`,
		browse: (filter) => `Recorrer: ${filter}`,
		stepTo: (step, name) => `${step}: ${name}`,
		copyLink: "Copiar enlace",
		share: "Compartir un enlace a esta Carta",
		linkCopied: "Enlace copiado",
		close: "Cerrar",
		previous: "Anterior",
		next: "Siguiente",
		inspectorHint: "Arrastra para girar · toca para voltear",
		cardView: (name, back) =>
			`${name}: ${back ? "reverso" : "anverso"} de la Carta. Arrastra o usa las flechas para girarla.`,
	},
};

export { galleryStrings };
export type { GalleryStrings };
