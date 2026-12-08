// PROTOTYPE, throwaway: UI strings for "Versus turn interface" (issue #15) in EN/PT/ES.
// Card names come from the existing per-language card files, matched by position.
import * as en from "../../../data/english/cards";
import * as pt from "../../../data/portuguese/cards";
import * as es from "../../../data/spanish/cards";
import { CARDS } from "../engine";

export type Lang = "en" | "pt" | "es";

const DATA = { en, pt, es };
const ORDER = Object.keys(CARDS); // philosophers, schools, ideas, as engine.ts builds it

export function cardText(id: string, lang: Lang) {
	const d = DATA[lang];
	const all = [...d.philosophers, ...d.schools, ...d.ideas];
	const c = all[ORDER.indexOf(id)];
	return { name: c?.name ?? CARDS[id].name, description: c?.description ?? "" };
}
export const nm = (id: string, lang: Lang) => cardText(id, lang).name;

type Dict = {
	you: string;
	computer: string;
	opponent: string;
	score: string;
	hand: string;
	deck: string;
	agora: string;
	combinations: string;
	history: string;
	noCombos: string;
	turnOf: (who: string) => string;
	yourTurn: string;
	thinking: string;
	opponentTurn: string;
	stepDraw: string;
	stepPlay: string;
	stepDiscard: string;
	doDraw: string;
	doPlay: string;
	doDiscard: (n: number) => string;
	playNothing: string;
	keys: string;
	discardTitle: string;
	discardBody: string;
	turnN: (n: number) => string;
	reasonSchool: (p: string, s: string) => string;
	reasonFounder: (p: string, s: string) => string;
	reasonIdea: (p: string, i: string) => string;
	reasonComplete: (s: string) => string;
	// setup
	versus: string;
	playAgainst: string;
	vsComputer: string;
	vsComputerSub: string;
	online: string;
	onlineSub: string;
	difficulty: string;
	easy: string;
	normal: string;
	hard: string;
	easyHint: string;
	normalHint: string;
	hardHint: string;
	fastOpponent: string;
	fastHint: string;
	start: string;
	createRoom: string;
	roomLink: string;
	copy: string;
	waiting: string;
	back: string;
	firstRandom: string;
	// end
	gameOver: string;
	youWin: string;
	youLose: string;
	draw: string;
	combosPts: string;
	completeSchools: string;
	total: string;
	tiebreak: (a: number, b: number) => string;
	tieDraw: string;
	rematch: string;
	changeSettings: string;
	menu: string;
	none: string;
};

export const T: Record<Lang, Dict> = {
	en: {
		you: "You",
		computer: "Computer",
		opponent: "Opponent",
		score: "Score",
		hand: "Hand",
		deck: "Deck",
		agora: "Agora",
		combinations: "Combinations",
		history: "History",
		noCombos: "No Combinations yet.",
		turnOf: (w) => `${w}'s turn`,
		yourTurn: "Your turn",
		thinking: "The Computer is thinking…",
		opponentTurn: "Waiting for your opponent…",
		stepDraw: "Draw",
		stepPlay: "Play",
		stepDiscard: "Discard",
		doDraw: "Draw 1: the Deck or an Agora card",
		doPlay: "Play 1 card into your Area, or play nothing",
		doDiscard: (n) => `Discard ${n}: tap a card in your Hand`,
		playNothing: "Play nothing",
		keys: "D Deck · 1–3 Agora · 1–7 pick · Enter play · P nothing",
		discardTitle: "Discard 1",
		discardBody:
			"You have more than 7 cards. Tap a card in your Hand to discard it. It leaves the game.",
		turnN: (n) => `Turn ${n}`,
		reasonSchool: (p, s) => `${p} belongs to the ${s}`,
		reasonFounder: (p, s) => `${p} founded the ${s} (2 + 1 founder)`,
		reasonIdea: (p, i) => `${p} held "${i}"`,
		reasonComplete: (s) => `Complete School: ${s}`,
		versus: "Versus",
		playAgainst: "Play against",
		vsComputer: "The Computer",
		vsComputerSub: "On this device",
		online: "A friend online",
		onlineSub: "Share a Room link",
		difficulty: "Difficulty",
		easy: "Easy",
		normal: "Normal",
		hard: "Hard",
		easyHint: "Plays loosely and never blocks you.",
		normalHint: "Takes the best points it can see.",
		hardHint: "Plans Complete Schools and takes cards you need.",
		fastOpponent: "Fast opponent",
		fastHint: "Skip the Computer's thinking pauses.",
		start: "Start game",
		createRoom: "Create Room",
		roomLink: "Send this link to your friend:",
		copy: "Copy",
		waiting: "Waiting for your friend to join…",
		back: "Back",
		firstRandom: "Who goes first is chosen at random.",
		gameOver: "Game over",
		youWin: "You win!",
		youLose: "You lose",
		draw: "Draw",
		combosPts: "Combinations",
		completeSchools: "Complete Schools",
		total: "Total",
		tiebreak: (a, b) =>
			`Tied on points: decided by Combinations made (${a} to ${b}).`,
		tieDraw: "Tied on points and on Combinations made.",
		rematch: "Rematch",
		changeSettings: "Change settings",
		menu: "Main menu",
		none: "none",
	},
	pt: {
		you: "Você",
		computer: "Computador",
		opponent: "Adversário",
		score: "Pontos",
		hand: "Mão",
		deck: "Baralho",
		agora: "Ágora",
		combinations: "Combinações",
		history: "Histórico",
		noCombos: "Nenhuma Combinação ainda.",
		turnOf: (w) => `Vez de ${w}`,
		yourTurn: "Sua vez",
		thinking: "O Computador está pensando…",
		opponentTurn: "Aguardando seu adversário…",
		stepDraw: "Comprar",
		stepPlay: "Jogar",
		stepDiscard: "Descartar",
		doDraw: "Compre 1: do Baralho ou da Ágora",
		doPlay: "Jogue 1 carta na sua Área, ou não jogue nada",
		doDiscard: (n) => `Descarte ${n}: toque numa carta da sua Mão`,
		playNothing: "Não jogar",
		keys: "D Baralho · 1–3 Ágora · 1–7 escolher · Enter jogar · P nada",
		discardTitle: "Descarte 1",
		discardBody:
			"Você tem mais de 7 cartas. Toque numa carta da sua Mão para descartá-la. Ela sai do jogo.",
		turnN: (n) => `Rodada ${n}`,
		reasonSchool: (p, s) => `${p} pertence à ${s}`,
		reasonFounder: (p, s) => `${p} fundou a ${s} (2 + 1 fundador)`,
		reasonIdea: (p, i) => `${p} defendia "${i}"`,
		reasonComplete: (s) => `Escola Completa: ${s}`,
		versus: "Versus",
		playAgainst: "Jogar contra",
		vsComputer: "O Computador",
		vsComputerSub: "Neste dispositivo",
		online: "Um amigo online",
		onlineSub: "Compartilhe o link de uma Sala",
		difficulty: "Dificuldade",
		easy: "Fácil",
		normal: "Normal",
		hard: "Difícil",
		easyHint: "Joga solto e nunca bloqueia você.",
		normalHint: "Pega os melhores pontos que vê.",
		hardHint: "Planeja Escolas Completas e pega as cartas de que você precisa.",
		fastOpponent: "Adversário rápido",
		fastHint: "Pular as pausas do Computador.",
		start: "Começar",
		createRoom: "Criar Sala",
		roomLink: "Envie este link ao seu amigo:",
		copy: "Copiar",
		waiting: "Aguardando seu amigo entrar…",
		back: "Voltar",
		firstRandom: "Quem começa é sorteado.",
		gameOver: "Fim de jogo",
		youWin: "Você venceu!",
		youLose: "Você perdeu",
		draw: "Empate",
		combosPts: "Combinações",
		completeSchools: "Escolas Completas",
		total: "Total",
		tiebreak: (a, b) =>
			`Empate nos pontos: decidido pelas Combinações feitas (${a} a ${b}).`,
		tieDraw: "Empate nos pontos e nas Combinações feitas.",
		rematch: "Revanche",
		changeSettings: "Mudar opções",
		menu: "Menu principal",
		none: "nenhuma",
	},
	es: {
		you: "Tú",
		computer: "Computadora",
		opponent: "Rival",
		score: "Puntos",
		hand: "Mano",
		deck: "Mazo",
		agora: "Ágora",
		combinations: "Combinaciones",
		history: "Historial",
		noCombos: "Aún no hay Combinaciones.",
		turnOf: (w) => `Turno de ${w}`,
		yourTurn: "Tu turno",
		thinking: "La Computadora está pensando…",
		opponentTurn: "Esperando a tu rival…",
		stepDraw: "Robar",
		stepPlay: "Jugar",
		stepDiscard: "Descartar",
		doDraw: "Roba 1: del Mazo o del Ágora",
		doPlay: "Juega 1 carta en tu Área, o no juegues nada",
		doDiscard: (n) => `Descarta ${n}: toca una carta de tu Mano`,
		playNothing: "No jugar",
		keys: "D Mazo · 1–3 Ágora · 1–7 elegir · Enter jugar · P nada",
		discardTitle: "Descarta 1",
		discardBody:
			"Tienes más de 7 cartas. Toca una carta de tu Mano para descartarla. Sale del juego.",
		turnN: (n) => `Ronda ${n}`,
		reasonSchool: (p, s) => `${p} pertenece a la ${s}`,
		reasonFounder: (p, s) => `${p} fundó la ${s} (2 + 1 fundador)`,
		reasonIdea: (p, i) => `${p} sostenía "${i}"`,
		reasonComplete: (s) => `Escuela Completa: ${s}`,
		versus: "Versus",
		playAgainst: "Jugar contra",
		vsComputer: "La Computadora",
		vsComputerSub: "En este dispositivo",
		online: "Un amigo en línea",
		onlineSub: "Comparte el enlace de una Sala",
		difficulty: "Dificultad",
		easy: "Fácil",
		normal: "Normal",
		hard: "Difícil",
		easyHint: "Juega suelto y nunca te bloquea.",
		normalHint: "Toma los mejores puntos que ve.",
		hardHint: "Planea Escuelas Completas y toma las cartas que necesitas.",
		fastOpponent: "Rival rápido",
		fastHint: "Saltar las pausas de la Computadora.",
		start: "Empezar",
		createRoom: "Crear Sala",
		roomLink: "Envía este enlace a tu amigo:",
		copy: "Copiar",
		waiting: "Esperando a que tu amigo entre…",
		back: "Volver",
		firstRandom: "Quién empieza se sortea.",
		gameOver: "Fin del juego",
		youWin: "¡Ganaste!",
		youLose: "Perdiste",
		draw: "Empate",
		combosPts: "Combinaciones",
		completeSchools: "Escuelas Completas",
		total: "Total",
		tiebreak: (a, b) =>
			`Empate en puntos: lo decide el número de Combinaciones (${a} a ${b}).`,
		tieDraw: "Empate en puntos y en Combinaciones.",
		rematch: "Revancha",
		changeSettings: "Cambiar opciones",
		menu: "Menú principal",
		none: "ninguna",
	},
};
