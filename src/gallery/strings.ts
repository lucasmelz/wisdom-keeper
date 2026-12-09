import type { CardKind, Language } from "../cards";

// Text of the Gallery. One dictionary per language, so a missing translation
// is a type error.

type GalleryStrings = {
	kinds: Record<CardKind, string>;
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
	close: string;
	previous: string;
	next: string;
	inspectorHint: string;
	/** Names the inspected Card's 3D view, the side it shows, and how to turn it. */
	cardView: (name: string, back: boolean) => string;
};

const galleryStrings: Record<Language, GalleryStrings> = {
	English: {
		kinds: { philosopher: "Philosopher", school: "School", idea: "Idea" },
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
		close: "Close",
		previous: "Previous",
		next: "Next",
		inspectorHint: "Drag to rotate · tap to flip",
		cardView: (name, back) =>
			`${name}: ${back ? "back" : "front"} of the Card. Drag or use the arrow keys to turn it.`,
	},
	Portuguese: {
		kinds: { philosopher: "Filósofo", school: "Escola", idea: "Ideia" },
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
		close: "Fechar",
		previous: "Anterior",
		next: "Próxima",
		inspectorHint: "Arraste para girar · toque para virar",
		cardView: (name, back) =>
			`${name}: ${back ? "verso" : "frente"} da Carta. Arraste ou use as setas para girá-la.`,
	},
	Spanish: {
		kinds: { philosopher: "Filósofo", school: "Escuela", idea: "Idea" },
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
