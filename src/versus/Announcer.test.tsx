import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Language } from "../cards";
import {
	type GameState,
	type Move,
	type Seat,
	applyMove,
	createGame,
	defaultRules,
	playerView,
} from "../engine";
import { stacked } from "../engine/scripted";
import { axe } from "../test/axe";
import { Announcer } from "./Announcer";
import type { Said } from "./announce";

// The live region of the Versus table: what a screen reader says after each
// move, and the table read aloud with T. Rendered from a scripted game: a
// stacked deal and fixed moves, you in Seat 0 going first.

// Hands with no Combinations between them, unless a test plays one.
const dealt = stacked({
	hands: [
		["thales", "pythagoras", "heraclitus", "parmenides", "leucippus"],
		["socrates", "zeno", "anaxagoras", "democritus", "melissus"],
	],
	agora: ["plato", "aristotle", "ionian-school"],
	deck: [
		"strato",
		"xenocrates",
		"speusippus",
		"anaximander",
		"theophrastus",
		"cratylus",
		"philolaus",
	],
});

const deal = () => createGame(1, defaultRules, dealt);

/** What the live region holds after these moves, one entry per move. */
const said = (moves: Move[], state: GameState = deal()): Said[] =>
	moves.reduce<{ state: GameState; said: Said[] }>(
		(acc, move, index) => {
			const { state, events } = applyMove(acc.state, move);
			return {
				state,
				said: [
					...acc.said,
					{ id: index + 1, kind: "move", events, view: playerView(state, 0) },
				],
			};
		},
		{ state, said: [] },
	).said;

/** Each entry of the live region, oldest first. */
const lines = () =>
	Array.from(
		screen.getByRole("log").querySelectorAll("p"),
		(p) => p.textContent,
	);

describe("the live region", () => {
	it("says the Card you draw from the Deck", () => {
		render(
			<Announcer
				language="English"
				said={said([{ seat: 0, kind: "drawDeck" }])}
			/>,
		);

		expect(lines()).toEqual(["You draw Strato of Lampsacus from the Deck."]);
	});

	it("follows draws, plays, Combinations, scores and turns", async () => {
		const { container } = render(
			<Announcer language="English" said={said(twoTurnsEach)} />,
		);

		expect(lines()).toEqual([
			"You draw Ionian School from the Agora. Strato of Lampsacus joins the Agora.",
			"You play Thales of Miletus. Computer is thinking…",
			"Computer draws from the Deck.",
			"Computer plays Socrates. Your turn: Draw.",
			"You draw Speusippus from the Deck.",
			"You play Ionian School. Combination · +3: Thales of Miletus founded the Ionian School. Score: You 3, Computer 0. Computer is thinking…",
			"Computer draws Plato from the Agora. Anaximander of Miletus joins the Agora.",
			"Computer plays nothing. Your turn: Draw.",
		]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each<[Language, string[]]>([
		[
			"Portuguese",
			[
				"Você compra Escola Jônica da Ágora. Estratão de Lâmpsaco entra na Ágora.",
				"Você joga Tales de Mileto. O Computador está pensando…",
				"O Computador compra do Baralho.",
				"O Computador joga Sócrates. Sua vez: Comprar.",
				"Você compra Espeusipo do Baralho.",
				"Você joga Escola Jônica. Combinação · +3: Tales de Mileto fundou a Escola Jônica. Placar: Você 3, Computador 0. O Computador está pensando…",
				"O Computador compra Platão da Ágora. Anaximandro de Mileto entra na Ágora.",
				"O Computador não joga nada. Sua vez: Comprar.",
			],
		],
		[
			"Spanish",
			[
				"Robas Escuela Jónica del Ágora. Estratón de Lámpsaco entra en el Ágora.",
				"Juegas Tales de Mileto. La Computadora está pensando…",
				"La Computadora roba del Mazo.",
				"La Computadora juega Sócrates. Tu turno: Robar.",
				"Robas Espeusipo del Mazo.",
				"Juegas Escuela Jónica. Combinación · +3: Tales de Mileto fundó la Escuela Jónica. Puntuación: Tú 3, Computadora 0. La Computadora está pensando…",
				"La Computadora roba Platón del Ágora. Anaximandro de Mileto entra en el Ágora.",
				"La Computadora no juega nada. Tu turno: Robar.",
			],
		],
	])("is written in %s", (language, expected) => {
		render(<Announcer language={language} said={said(twoTurnsEach)} />);

		expect(lines()).toEqual(expected);
	});

	it("never names the Card the Computer draws from the Deck", () => {
		render(<Announcer language="English" said={said(twoTurnsEach)} />);

		// Xenocrates went from the Deck to the Computer's Hand.
		expect(screen.getByRole("log")).not.toHaveTextContent("Xenocrates");
	});

	it("asks you to discard once your Hand is over the limit", () => {
		const drawAndKeep = (seat: Seat): Move[] => [
			{ seat, kind: "drawDeck" },
			{ seat, kind: "playNothing" },
		];
		render(
			<Announcer
				language="English"
				said={said([
					...drawAndKeep(0),
					...drawAndKeep(1),
					...drawAndKeep(0),
					...drawAndKeep(1),
					...drawAndKeep(0),
					{ seat: 0, kind: "discard", card: "pythagoras" },
				])}
			/>,
		);

		expect(lines().slice(-2)).toEqual([
			"You play nothing. Discard step: pick 1 Card from your Hand.",
			"You discard Pythagoras. Computer is thinking…",
		]);
	});

	/** No Deck: the game ends once the three Agora Cards are drawn. */
	const lastCards = (agora: string[]) =>
		createGame(
			1,
			defaultRules,
			stacked({
				hands: [
					["thales", "pythagoras", "heraclitus", "parmenides", "leucippus"],
					["socrates", "zeno", "anaxagoras", "democritus", "melissus"],
				],
				agora,
			}),
		);

	it("says who won, and the final scores", () => {
		render(
			<Announcer
				language="English"
				said={said(
					[
						{ seat: 0, kind: "drawAgora", slot: 0 },
						{ seat: 0, kind: "play", card: "thales" },
						{ seat: 1, kind: "drawAgora", slot: 1 },
						{ seat: 1, kind: "playNothing" },
						{ seat: 0, kind: "drawAgora", slot: 2 },
						{ seat: 0, kind: "play", card: "ionian-school" },
						{ seat: 1, kind: "playNothing" },
					],
					lastCards(["ionian-school", "plato", "aristotle"]),
				)}
			/>,
		);

		expect(lines().slice(-2)).toEqual([
			"You play Ionian School. Combination · +3: Thales of Miletus founded the Ionian School. Score: You 3, Computer 0. Computer is thinking…",
			"Computer plays nothing. You win! Score: You 3, Computer 0.",
		]);
	});

	it.each<[string, Move[], string]>([
		[
			"a loss",
			[
				{ seat: 0, kind: "drawAgora", slot: 1 },
				{ seat: 0, kind: "playNothing" },
				{ seat: 1, kind: "drawAgora", slot: 0 },
				{ seat: 1, kind: "play", card: "socratic-school" },
				{ seat: 0, kind: "drawAgora", slot: 2 },
				{ seat: 0, kind: "playNothing" },
				{ seat: 1, kind: "play", card: "socrates" },
			],
			// The final total adds the Complete Socratic School's +5.
			"Computer plays Socrates. Combination · +3: Socrates founded the Socratic School. You lose. Score: You 0, Computer 8.",
		],
		[
			"a draw",
			[
				{ seat: 0, kind: "drawAgora", slot: 1 },
				{ seat: 0, kind: "playNothing" },
				{ seat: 1, kind: "drawAgora", slot: 0 },
				{ seat: 1, kind: "playNothing" },
				{ seat: 0, kind: "drawAgora", slot: 2 },
				{ seat: 0, kind: "playNothing" },
				{ seat: 1, kind: "playNothing" },
			],
			"Computer plays nothing. It’s a draw. Score: You 0, Computer 0.",
		],
	])("ends %s in a sentence of its own", (_, moves, last) => {
		render(
			<Announcer
				language="English"
				said={said(moves, lastCards(["socratic-school", "plato", "aristotle"]))}
			/>,
		);

		expect(lines().at(-1)).toBe(last);
	});

	it("says the draw to make when the Deck is empty", () => {
		render(
			<Announcer
				language="English"
				said={said(
					[
						{ seat: 0, kind: "drawAgora", slot: 0 },
						{ seat: 0, kind: "playNothing" },
						{ seat: 1, kind: "drawAgora", slot: 1 },
						{ seat: 1, kind: "playNothing" },
					],
					lastCards(["ionian-school", "plato", "aristotle"]),
				)}
			/>,
		);

		expect(lines().at(-1)).toBe(
			"Computer plays nothing. Your turn: Draw. Draw a Card from the Agora (1–3): the Deck is empty.",
		);
	});

	it.each<[Language, string]>([
		[
			"English",
			"Versus the Computer. Score points with Combinations in your Area: a Philosopher with their School, or with an Idea they held. " +
				"A School with all of its Philosophers earns a bonus at the end. " +
				"Each turn, draw a Card, then play one into your Area or play nothing. If your Hand holds more than 7 Cards, discard one. " +
				"The game ends once there is nothing left to draw. " +
				"Keys: D draws from the Deck and 1–3 from the Agora. 1–8 picks a Card in your Hand, Enter plays it and P plays nothing. " +
				"T reads the table aloud, and ? lists every key. " +
				"Your turn: Draw.",
		],
		[
			"Portuguese",
			"Contra o Computador. Marque pontos com Combinações na sua Área: um Filósofo com a sua Escola, ou com uma Ideia que defendeu. " +
				"Uma Escola com todos os seus Filósofos ganha um bônus no final. " +
				"A cada turno, compre uma Carta e depois jogue uma na sua Área ou não jogue nada. Se a sua Mão tiver mais de 7 Cartas, descarte uma. " +
				"A partida termina quando não houver mais nada para comprar. " +
				"Teclas: D compra do Baralho e 1–3 da Ágora. 1–8 escolhe uma Carta da sua Mão, Enter a joga e P não joga nada. " +
				"T lê a mesa em voz alta, e ? lista todas as teclas. " +
				"Sua vez: Comprar.",
		],
		[
			"Spanish",
			"Contra la Computadora. Suma puntos con Combinaciones en tu Área: un Filósofo con su Escuela, o con una Idea que sostuvo. " +
				"Una Escuela con todos sus Filósofos gana un bono al final. " +
				"En cada turno, roba una Carta y luego juega una en tu Área o no juegues nada. Si tu Mano tiene más de 7 Cartas, descarta una. " +
				"La partida termina cuando no queda nada por robar. " +
				"Teclas: D roba del Mazo y 1–3 del Ágora. 1–8 elige una Carta de tu Mano, Enter la juega y P no juega nada. " +
				"T lee la mesa en voz alta, y ? lista todas las teclas. " +
				"Tu turno: Robar.",
		],
	])("explains the game as it starts, in %s", (language, text) => {
		const view = playerView(deal(), 0);

		render(
			<Announcer language={language} said={[{ id: 1, kind: "start", view }]} />,
		);

		expect(lines()).toEqual([text]);
	});

	it("gives the keys and the Hand limit from the rules", () => {
		const rules = { ...defaultRules, agoraSize: 2, handLimit: 5 };
		const view = playerView(createGame(1, rules), 0);

		render(
			<Announcer language="English" said={[{ id: 1, kind: "start", view }]} />,
		);

		expect(lines()[0]).toContain(
			"If your Hand holds more than 5 Cards, discard one.",
		);
		expect(lines()[0]).toContain(
			"D draws from the Deck and 1–2 from the Agora. 1–6 picks a Card",
		);
	});

	it("says whose turn starts the game, with your compensation draw", () => {
		const rules = {
			...defaultRules,
			secondPlayerCompensation: { kind: "agoraFirstDraw" },
		} as const;
		const second = createGame(1, rules, { ...dealt, firstSeat: 1 });
		const view = playerView(second, 0);

		render(
			<Announcer language="English" said={[{ id: 1, kind: "start", view }]} />,
		);

		expect(lines()[0]).toMatch(
			/ Your turn: Draw\. You play second: draw your first Card from the Agora \(1–3\)\.$/,
		);
	});
});

describe("reading the table aloud (T)", () => {
	/** The live region once T is pressed after these moves. */
	const readAloud = (moves: Move[], state: GameState = deal()) => {
		const after = moves.reduce(
			(game, move) => applyMove(game, move).state,
			state,
		);
		return [{ id: 1, kind: "table", view: playerView(after, 0) } as const];
	};

	it("reads your Hand, the Agora and both Areas", async () => {
		const { container } = render(
			<Announcer
				language="English"
				said={readAloud(twoTurnsEach.slice(0, 4))}
			/>,
		);

		expect(lines()).toEqual([
			"Your Hand: 1 Pythagoras, 2 Heraclitus, 3 Parmenides of Elea, 4 Leucippus, 5 Ionian School. " +
				"Agora: 1 Plato, 2 Aristotle, 3 Strato of Lampsacus. Deck · 5 left. " +
				"Your Area: Thales of Miletus. " +
				"Computer’s Area: Socrates.",
		]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each<[Language, string]>([
		[
			"English",
			"Your Hand: 1 Thales of Miletus, 2 Pythagoras, 3 Heraclitus, 4 Parmenides of Elea, 5 Leucippus. " +
				"Agora: 1 Plato, 2 Aristotle, 3 Ionian School. Deck · 7 left. " +
				"Your Area: empty. Computer’s Area: empty.",
		],
		[
			"Portuguese",
			"Sua Mão: 1 Tales de Mileto, 2 Pitágoras, 3 Heráclito, 4 Parmênides de Eleia, 5 Leucipo. " +
				"Ágora: 1 Platão, 2 Aristóteles, 3 Escola Jônica. Baralho · 7 restantes. " +
				"Sua Área: vazia. Área do Computador: vazia.",
		],
		[
			"Spanish",
			"Tu Mano: 1 Tales de Mileto, 2 Pitágoras, 3 Heráclito, 4 Parménides de Elea, 5 Leucipo. " +
				"Ágora: 1 Platón, 2 Aristóteles, 3 Escuela Jónica. Mazo · 7 restantes. " +
				"Tu Área: vacía. Área de la Computadora: vacía.",
		],
	])("says an empty Area, in %s", (language, text) => {
		render(<Announcer language={language} said={readAloud([])} />);

		expect(lines()).toEqual([text]);
	});

	it("skips an Agora slot left empty, keeping each Card's key", () => {
		const view = playerView(deal(), 0);
		view.agora = ["plato", null, "ionian-school"];

		render(
			<Announcer language="English" said={[{ id: 1, kind: "table", view }]} />,
		);

		expect(lines()[0]).toContain("Agora: 1 Plato, 3 Ionian School.");
	});
});

/** Two turns each: you score Thales with the Ionian School on your second. */
const twoTurnsEach: Move[] = [
	{ seat: 0, kind: "drawAgora", slot: 2 },
	{ seat: 0, kind: "play", card: "thales" },
	{ seat: 1, kind: "drawDeck" },
	{ seat: 1, kind: "play", card: "socrates" },
	{ seat: 0, kind: "drawDeck" },
	{ seat: 0, kind: "play", card: "ionian-school" },
	{ seat: 1, kind: "drawAgora", slot: 0 },
	{ seat: 1, kind: "playNothing" },
];
