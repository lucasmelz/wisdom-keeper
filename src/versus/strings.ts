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
		/** Before a Card is picked, with the Hand size for the keys. */
		pick: (handSize: number) => string;
		/** The button, such as "Discard Zeno of Elea". */
		button: (name: string) => string;
		orEnter: string;
	};
	/** Names the screen for screen readers. */
	title: string;
	instructions: {
		/** Draw, with the number of Agora slots for the keys. */
		draw: (agora: number) => string;
		/** Draw while the Deck is empty. */
		drawAgora: (agora: number) => string;
		/** The second player's first draw, from the Agora only. */
		drawCompensation: (agora: number) => string;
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
	agora: string;
	yourArea: string;
	computerArea: string;
	discards: string;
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
		/**
		 * One row per key, in the order the sheet lists them, with the number
		 * of Agora slots and the most Cards a Hand can hold for the digit keys.
		 */
		keys: (agora: number, hand: number) => [key: string, what: string][];
	};
};

/** The digit keys for a row of Cards, such as "1–3". */
const digitKeys = (count: number) => (count > 1 ? `1–${count}` : "1");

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
			pick: (size) =>
				`Drag a Card to the discard pile, tap one, or press ${digitKeys(size)}.`,
			button: (name) => `Discard ${name}`,
			orEnter: "or press Enter",
		},
		title: "Versus the Computer",
		instructions: {
			draw: (agora) =>
				`Draw a Card: drag or tap the Deck (D) or an Agora Card (${digitKeys(agora)}).`,
			drawAgora: (agora) =>
				`Draw a Card from the Agora (${digitKeys(agora)}): the Deck is empty.`,
			drawCompensation: (agora) =>
				`You play second: draw your first Card from the Agora (${digitKeys(agora)}).`,
			play: (size) =>
				`Play a Card: drag one from your Hand to your Area, or tap one to lift it (${digitKeys(size)}). Or play nothing (P).`,
			playLifted:
				"Play a Card into your Area: tap it again or tap your Area, or press Enter. Or play nothing (P).",
			discard: "Discard step: pick 1 Card from your Hand.",
			computer: "The Computer is taking its turn. The table is locked.",
		},
		playNothing: "Play nothing",
		enlargeHint: "Hover, hold or press E to enlarge a Card",
		deckLeft: (count) => `Deck · ${count} left`,
		agora: "Agora",
		yourArea: "Your Area",
		computerArea: "Computer’s Area",
		discards: "Discards",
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
			keys: (agora, hand) => [
				["D", "Draw from the Deck"],
				[digitKeys(agora), "Draw from the Agora"],
				[digitKeys(hand), "Pick a Card in your Hand"],
				["Enter", "Play or confirm"],
				["P", "Play nothing"],
				["E", "Enlarge a Card"],
				["← →", "The Card before or after, when enlarged"],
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
			pick: (size) =>
				`Arraste uma Carta até a pilha de descarte, toque numa, ou pressione ${digitKeys(size)}.`,
			button: (name) => `Descartar ${name}`,
			orEnter: "ou pressione Enter",
		},
		title: "Contra o Computador",
		instructions: {
			draw: (agora) =>
				`Compre uma Carta: arraste ou toque no Baralho (D) ou numa Carta da Ágora (${digitKeys(agora)}).`,
			drawAgora: (agora) =>
				`Compre uma Carta da Ágora (${digitKeys(agora)}): o Baralho acabou.`,
			drawCompensation: (agora) =>
				`Você joga em segundo: compre sua primeira Carta da Ágora (${digitKeys(agora)}).`,
			play: (size) =>
				`Jogue uma Carta: arraste uma da sua Mão até a sua Área, ou toque numa para levantá-la (${digitKeys(size)}). Ou não jogue nada (P).`,
			playLifted:
				"Jogue uma Carta na sua Área: toque nela de novo ou na sua Área, ou pressione Enter. Ou não jogue nada (P).",
			discard: "Passo de descarte: escolha 1 Carta da sua Mão.",
			computer: "O Computador está jogando. A mesa está bloqueada.",
		},
		playNothing: "Não jogar nada",
		enlargeHint: "Passe o cursor, segure ou pressione E para ampliar uma Carta",
		deckLeft: (count) =>
			`Baralho · ${count} ${count === 1 ? "restante" : "restantes"}`,
		agora: "Ágora",
		yourArea: "Sua Área",
		computerArea: "Área do Computador",
		discards: "Descartes",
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
			keys: (agora, hand) => [
				["D", "Comprar do Baralho"],
				[digitKeys(agora), "Comprar da Ágora"],
				[digitKeys(hand), "Escolher uma Carta da sua Mão"],
				["Enter", "Jogar ou confirmar"],
				["P", "Não jogar nada"],
				["E", "Ampliar uma Carta"],
				["← →", "A Carta anterior ou seguinte, quando ampliada"],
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
			pick: (size) =>
				`Arrastra una Carta a la pila de descartes, toca una, o pulsa ${digitKeys(size)}.`,
			button: (name) => `Descartar ${name}`,
			orEnter: "o pulsa Enter",
		},
		title: "Contra la Computadora",
		instructions: {
			draw: (agora) =>
				`Roba una Carta: arrastra o toca el Mazo (D) o una Carta del Ágora (${digitKeys(agora)}).`,
			drawAgora: (agora) =>
				`Roba una Carta del Ágora (${digitKeys(agora)}): el Mazo se acabó.`,
			drawCompensation: (agora) =>
				`Juegas en segundo lugar: roba tu primera Carta del Ágora (${digitKeys(agora)}).`,
			play: (size) =>
				`Juega una Carta: arrastra una de tu Mano a tu Área, o toca una para levantarla (${digitKeys(size)}). O no juegues nada (P).`,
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
		agora: "Ágora",
		yourArea: "Tu Área",
		computerArea: "Área de la Computadora",
		discards: "Descartes",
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
			keys: (agora, hand) => [
				["D", "Robar del Mazo"],
				[digitKeys(agora), "Robar del Ágora"],
				[digitKeys(hand), "Elegir una Carta de tu Mano"],
				["Enter", "Jugar o confirmar"],
				["P", "No jugar nada"],
				["E", "Ampliar una Carta"],
				["← →", "La Carta anterior o siguiente, cuando está ampliada"],
				["?", "Esta hoja"],
				["Esc", "Cerrar o volver"],
			],
		},
	},
};

export { versusStrings };
export type { VersusStrings };
