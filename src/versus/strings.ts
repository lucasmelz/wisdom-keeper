import type { Language } from "../cards";
import type { Difficulty } from "../engine";

// Text of Versus mode. One dictionary per language, so a missing translation
// is a type error. The English follows the design canvas; PT and ES are
// translated from it.

type VersusStrings = {
	you: string;
	computer: string;
	difficulties: Record<Difficulty, string>;
	/** Combinations made, such as "3 Combinations". */
	combinations: (count: number) => string;
	/** The opponent's Hand size and Combinations, such as "Hand 6 · 2 Combinations". */
	opponentSummary: (hand: number, combinations: number) => string;
	/** Names the step chips. */
	yourTurn: string;
	steps: Record<"draw" | "play" | "discard", string>;
	/** Read after a step already taken, such as "Draw, done". */
	done: string;
	thinking: string;
	shortcutsButton: string;
	leave: string;
	discard: {
		stepOf: string;
		title: string;
		body: (handSize: number, handLimit: number) => string;
		/** Before a Card is picked, such as "Tap a Card in your Hand, or press 1–8." */
		pick: (handSize: number) => string;
		/** The button, such as "Discard Zeno of Elea". */
		button: (name: string) => string;
		orEnter: string;
	};
	/** Names the screen for screen readers. */
	title: string;
	instructions: {
		draw: string;
		/** Draw while the Deck is empty. */
		drawAgora: string;
		/** Play, before a Card is lifted, with the Hand size for the keys. */
		play: (handSize: number) => string;
		/** Play, once a Card is lifted. */
		playLifted: string;
		discard: string;
		computer: string;
	};
	playNothing: string;
	enlargeHint: string;
	/** The Deck's label, such as "Deck · 11 left". */
	deckLeft: (count: number) => string;
	drawFromDeck: string;
	agora: string;
	/** An Agora Card to draw: its name and key. */
	drawFromAgora: (name: string, key: number) => string;
	yourArea: string;
	computerArea: string;
	discards: string;
	/** Names the 3D table for screen readers. */
	table: string;
	gameOver: {
		win: string;
		lose: string;
		draw: string;
		/** The final score, such as "You 23 · Computer 19". */
		score: (you: number, computer: number) => string;
		/** How a tie on points was settled, such as "decided by Combinations made, 5 to 4". */
		tiebreak: (you: number, computer: number) => string;
		playAgain: string;
		mainMenu: string;
	};
	shortcuts: {
		title: string;
		close: string;
		/** One row per key, in the order the sheet lists them. */
		keys: [key: string, what: string][];
	};
};

const versusStrings: Record<Language, VersusStrings> = {
	English: {
		you: "You",
		computer: "Computer",
		difficulties: { easy: "Easy", normal: "Normal", hard: "Hard" },
		combinations: (count) =>
			`${count} ${count === 1 ? "Combination" : "Combinations"}`,
		opponentSummary: (hand, combinations) =>
			`Hand ${hand} · ${versusStrings.English.combinations(combinations)}`,
		yourTurn: "Your turn",
		steps: { draw: "Draw", play: "Play", discard: "Discard" },
		done: "done",
		thinking: "Computer is thinking…",
		shortcutsButton: "Keyboard shortcuts (?)",
		leave: "Leave",
		discard: {
			stepOf: "Step 3 of 3",
			title: "Discard 1 Card",
			body: (size, limit) =>
				`You hold ${size} Cards and the limit is ${limit}. Pick one from your Hand: it leaves the game for good, face up.`,
			pick: (size) => `Tap a Card in your Hand, or press 1–${size}.`,
			button: (name) => `Discard ${name}`,
			orEnter: "or press Enter",
		},
		title: "Versus the Computer",
		instructions: {
			draw: "Draw a Card: tap the Deck (D) or an Agora Card (1–3).",
			drawAgora: "Draw a Card from the Agora (1–3): the Deck is empty.",
			play: (size) =>
				`Play a Card: tap one in your Hand to lift it, or press 1–${size}. Or play nothing (P).`,
			playLifted:
				"Play a Card into your Area: tap it again or tap your Area, or press Enter. Or play nothing (P).",
			discard: "Discard step: pick 1 Card from your Hand.",
			computer: "The Computer is taking its turn. The table is locked.",
		},
		playNothing: "Play nothing",
		enlargeHint: "Hover, hold or press E to enlarge a Card",
		deckLeft: (count) => `Deck · ${count} left`,
		drawFromDeck: "Draw from the Deck (D)",
		agora: "Agora",
		drawFromAgora: (name, key) => `Draw ${name} from the Agora (${key})`,
		yourArea: "Your Area",
		computerArea: "Computer’s Area",
		discards: "Discards",
		table: "The table",
		gameOver: {
			win: "You win!",
			lose: "You lose",
			draw: "Draw",
			score: (you, computer) => `You ${you} · Computer ${computer}`,
			tiebreak: (you, computer) =>
				`Tied on points: decided by Combinations made, ${you} to ${computer}.`,
			playAgain: "Play again",
			mainMenu: "Main Menu",
		},
		shortcuts: {
			title: "Keyboard shortcuts",
			close: "Close",
			keys: [
				["D", "Draw from the Deck"],
				["1–3", "Draw from the Agora"],
				["1–7", "Pick a Card in your Hand"],
				["Enter", "Play or confirm"],
				["P", "Play nothing"],
				["E", "Enlarge a Card"],
				["?", "This sheet"],
				["Esc", "Close or go back"],
			],
		},
	},
	Portuguese: {
		you: "Você",
		computer: "Computador",
		difficulties: { easy: "Fácil", normal: "Normal", hard: "Difícil" },
		combinations: (count) =>
			`${count} ${count === 1 ? "Combinação" : "Combinações"}`,
		opponentSummary: (hand, combinations) =>
			`Mão ${hand} · ${versusStrings.Portuguese.combinations(combinations)}`,
		yourTurn: "Sua vez",
		steps: { draw: "Comprar", play: "Jogar", discard: "Descartar" },
		done: "feito",
		thinking: "O Computador está pensando…",
		shortcutsButton: "Atalhos de teclado (?)",
		leave: "Sair",
		discard: {
			stepOf: "Passo 3 de 3",
			title: "Descartar 1 Carta",
			body: (size, limit) =>
				`Você tem ${size} Cartas e o limite é ${limit}. Escolha uma da sua Mão: ela sai do jogo para sempre, virada para cima.`,
			pick: (size) => `Toque numa Carta da sua Mão, ou pressione 1–${size}.`,
			button: (name) => `Descartar ${name}`,
			orEnter: "ou pressione Enter",
		},
		title: "Contra o Computador",
		instructions: {
			draw: "Compre uma Carta: toque no Baralho (D) ou numa Carta da Ágora (1–3).",
			drawAgora: "Compre uma Carta da Ágora (1–3): o Baralho acabou.",
			play: (size) =>
				`Jogue uma Carta: toque numa da sua Mão para levantá-la, ou pressione 1–${size}. Ou não jogue nada (P).`,
			playLifted:
				"Jogue uma Carta na sua Área: toque nela de novo ou na sua Área, ou pressione Enter. Ou não jogue nada (P).",
			discard: "Passo de descarte: escolha 1 Carta da sua Mão.",
			computer: "O Computador está jogando. A mesa está bloqueada.",
		},
		playNothing: "Não jogar nada",
		enlargeHint: "Passe o cursor, segure ou pressione E para ampliar uma Carta",
		deckLeft: (count) =>
			`Baralho · ${count} ${count === 1 ? "restante" : "restantes"}`,
		drawFromDeck: "Comprar do Baralho (D)",
		agora: "Ágora",
		drawFromAgora: (name, key) => `Comprar ${name} da Ágora (${key})`,
		yourArea: "Sua Área",
		computerArea: "Área do Computador",
		discards: "Descartes",
		table: "A mesa",
		gameOver: {
			win: "Você venceu!",
			lose: "Você perdeu",
			draw: "Empate",
			score: (you, computer) => `Você ${you} · Computador ${computer}`,
			tiebreak: (you, computer) =>
				`Empate nos pontos: decidido pelas Combinações feitas, ${you} a ${computer}.`,
			playAgain: "Jogar de novo",
			mainMenu: "Menu Principal",
		},
		shortcuts: {
			title: "Atalhos de teclado",
			close: "Fechar",
			keys: [
				["D", "Comprar do Baralho"],
				["1–3", "Comprar da Ágora"],
				["1–7", "Escolher uma Carta da sua Mão"],
				["Enter", "Jogar ou confirmar"],
				["P", "Não jogar nada"],
				["E", "Ampliar uma Carta"],
				["?", "Esta folha"],
				["Esc", "Fechar ou voltar"],
			],
		},
	},
	Spanish: {
		you: "Tú",
		computer: "Computadora",
		difficulties: { easy: "Fácil", normal: "Normal", hard: "Difícil" },
		combinations: (count) =>
			`${count} ${count === 1 ? "Combinación" : "Combinaciones"}`,
		opponentSummary: (hand, combinations) =>
			`Mano ${hand} · ${versusStrings.Spanish.combinations(combinations)}`,
		yourTurn: "Tu turno",
		steps: { draw: "Robar", play: "Jugar", discard: "Descartar" },
		done: "hecho",
		thinking: "La Computadora está pensando…",
		shortcutsButton: "Atajos de teclado (?)",
		leave: "Salir",
		discard: {
			stepOf: "Paso 3 de 3",
			title: "Descartar 1 Carta",
			body: (size, limit) =>
				`Tienes ${size} Cartas y el límite es ${limit}. Elige una de tu Mano: sale del juego para siempre, boca arriba.`,
			pick: (size) => `Toca una Carta de tu Mano, o pulsa 1–${size}.`,
			button: (name) => `Descartar ${name}`,
			orEnter: "o pulsa Enter",
		},
		title: "Contra la Computadora",
		instructions: {
			draw: "Roba una Carta: toca el Mazo (D) o una Carta del Ágora (1–3).",
			drawAgora: "Roba una Carta del Ágora (1–3): el Mazo se acabó.",
			play: (size) =>
				`Juega una Carta: toca una de tu Mano para levantarla, o pulsa 1–${size}. O no juegues nada (P).`,
			playLifted:
				"Juega una Carta en tu Área: tócala otra vez o toca tu Área, o pulsa Enter. O no juegues nada (P).",
			discard: "Paso de descarte: elige 1 Carta de tu Mano.",
			computer: "La Computadora está jugando. La mesa está bloqueada.",
		},
		playNothing: "No jugar nada",
		enlargeHint:
			"Pasa el cursor, mantén pulsado o pulsa E para ampliar una Carta",
		deckLeft: (count) =>
			`Mazo · ${count} ${count === 1 ? "restante" : "restantes"}`,
		drawFromDeck: "Robar del Mazo (D)",
		agora: "Ágora",
		drawFromAgora: (name, key) => `Robar ${name} del Ágora (${key})`,
		yourArea: "Tu Área",
		computerArea: "Área de la Computadora",
		discards: "Descartes",
		table: "La mesa",
		gameOver: {
			win: "¡Ganaste!",
			lose: "Perdiste",
			draw: "Empate",
			score: (you, computer) => `Tú ${you} · Computadora ${computer}`,
			tiebreak: (you, computer) =>
				`Empate en puntos: lo decide el número de Combinaciones, ${you} a ${computer}.`,
			playAgain: "Jugar de nuevo",
			mainMenu: "Menú Principal",
		},
		shortcuts: {
			title: "Atajos de teclado",
			close: "Cerrar",
			keys: [
				["D", "Robar del Mazo"],
				["1–3", "Robar del Ágora"],
				["1–7", "Elegir una Carta de tu Mano"],
				["Enter", "Jugar o confirmar"],
				["P", "No jugar nada"],
				["E", "Ampliar una Carta"],
				["?", "Esta hoja"],
				["Esc", "Cerrar o volver"],
			],
		},
	},
};

export { versusStrings };
export type { VersusStrings };
