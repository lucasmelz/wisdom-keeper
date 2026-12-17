import type { Language } from "../cards";
import type { Difficulty } from "../engine";

// Text of Versus mode. One dictionary per language, so a missing translation
// is a type error. The English follows the design canvas; PT and ES are
// translated from it.
//
// DRAFT, for review by a native speaker before release: the PT and ES
// Combination reasons (`reasons`), the banner heading (`combinationFormed`),
// the School column labels (`columnLabel`), the history drawer (`history`),
// the Combination instruction line (`instructions.combination`), what the
// live region says (`say`), the T shortcut's row and the leave prompt
// (`leavePrompt`).

/** One side's moves, as the live region says them. */
type SaidMoves = {
	drawAgora: (card: string) => string;
	play: (card: string) => string;
	playNothing: string;
	discard: (card: string) => string;
};

/**
 * The words that name the opponent. `VersusStrings` holds the Computer's;
 * its `online` block holds an online Room opponent's, which `tableStrings`
 * puts in their place.
 */
type OpponentWords = {
	/** The opponent's name, as in the scoreboard bar and the history. */
	computer: string;
	/** The bar's chip while the opponent takes its turn. */
	thinking: string;
	title: string;
	computerArea: string;
	instructions: Pick<VersusStrings["instructions"], "computer" | "combination">;
	ledger: Pick<VersusStrings["ledger"], "computerSide">;
	say: Pick<
		VersusStrings["say"],
		"opening" | "computerDrawDeck" | "computer" | "scores"
	>;
};

type VersusStrings = {
	/** An online Room opponent's words, and a Room's own table words. */
	online: OpponentWords & {
		/** Under the opponent's name in the bar and the ledger. */
		room: string;
		/** The instruction line while your move waits on the Host. */
		pending: string;
		/** A rematch on the ledger: an offer the other player answers. */
		rematch: {
			/** Names the rematch's place among the ledger's buttons. */
			label: string;
			/** You offered, and wait for an answer. */
			offered: string;
			cancel: string;
			/** Your opponent offered. */
			received: string;
			accept: string;
			decline: string;
			/** Your opponent declined your offer: you may offer again. */
			declined: string;
			/** Your opponent left the Room: no rematch. */
			left: string;
		};
		/** While the other side of the Room is out of reach. */
		heldUp: {
			/** The bar's chip, and the instruction line, while you reconnect. */
			reconnecting: string;
			connectionLost: string;
			/** The bar's chip while the opponent does, and the line under it. */
			opponentReconnecting: string;
			waiting: string;
			/** The card once the opponent stays away. */
			title: string;
			body: string;
			keepWaiting: string;
			endGame: string;
			/** The bar's chip once you chose to keep waiting. */
			opponentAwaited: string;
		};
	};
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
	/** "Leave this game?" before leaving a game still on. */
	leavePrompt: {
		title: string;
		/** Against the Computer. */
		computer: string;
		/** In a Room. */
		room: string;
		leaveGame: string;
		keepPlaying: string;
	};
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
		/** Once your Combination forms and the turn passes to the Computer. */
		combination: string;
	};
	playNothing: string;
	enlargeHint: string;
	/** The board view's buttons and hints. */
	view: {
		zoomIn: string;
		zoomOut: string;
		/** Zooms back out to the whole table. */
		reset: string;
		/** Shown with the whole table in view. */
		zoomHint: string;
		/** Shown while zoomed in. */
		panHint: string;
	};
	/** The Deck's label, such as "Deck · 11 left". */
	deckLeft: (count: number) => string;
	agora: string;
	yourArea: string;
	computerArea: string;
	discards: string;
	setup: {
		eyebrow: string;
		title: string;
		/** Names the opponent cards for screen readers. */
		opponent: string;
		computer: { name: string; line: string };
		friend: { name: string; line: string };
		/** Names the difficulties for screen readers. */
		difficulty: string;
		hints: Record<Difficulty, string>;
		fast: string;
		fastHint: string;
		firstRandom: string;
		/** On the seal, under the ϕ. */
		start: string;
		/** Names the seal for screen readers. */
		startLabel: string;
		keys: string;
	};
	ledger: {
		/** Above the result, such as "The ledger · 14 turns each". */
		eyebrow: (turns: number) => string;
		win: string;
		lose: string;
		draw: string;
		/** The Computer's column, such as "Computer · Normal". */
		computerSide: (difficulty: string) => string;
		combinations: string;
		completeSchools: string;
		noneThisGame: string;
		/** Heads the second player's compensation, when the rules give any. */
		goingSecond: string;
		/** The compensation's row. */
		compensation: string;
		total: string;
		/**
		 * Beside the Total of the side that won a tie on points, such as
		 * "decided by Combinations made, 5 to 4".
		 */
		decidedBy: (mine: number, theirs: number) => string;
		/** Beside the other Totals of a tied game, such as "4 Combinations made". */
		made: (count: number) => string;
		rematch: string;
		changeSettings: string;
		mainMenu: string;
		seeTable: string;
		/** On the table once the ledger is put away: brings it back. */
		backToLedger: string;
	};
	/** Why a Combination scored, on the banner, in the history and the ledger. */
	reasons: {
		/** A Philosopher played with the School they founded. */
		founded: (philosopher: string, school: string) => string;
		/** A Philosopher played with their School. */
		belongs: (philosopher: string, school: string) => string;
		/** A Philosopher played with an Idea they held. */
		held: (philosopher: string, idea: string) => string;
	};
	/** Heads the banner when a Combination forms, such as "Combination · +3". */
	combinationFormed: (points: number) => string;
	/**
	 * Under a School column of an Area, such as "Ionian ◆ 1/3": the School's
	 * name without the word "School", ◆ when the School Card is in the Area
	 * and ◇ when it isn't, then its Philosophers there out of all of them.
	 */
	columnLabel: (
		school: string,
		hasSchool: boolean,
		philosophers: number,
		of: number,
	) => string;
	history: {
		title: string;
		/** Under the title. */
		subtitle: string;
		/** Before any Combination has formed. */
		empty: string;
		/** Each row's line, such as "Turn 9 · You". */
		turn: (turn: number, side: string) => string;
		/** The edge tab's text and its name for screen readers. */
		tab: string;
		open: string;
		close: string;
	};
	/** What the live region says, for screen-reader users. */
	say: {
		/**
		 * Who you play, said first as the game starts, such as "Versus the
		 * Computer."
		 */
		opening: string;
		/**
		 * How to play, said once as the game starts after the opening: the
		 * goal, a turn and the main keys, with the Agora slots, the most Cards
		 * a Hand can hold for the digit keys, and the Hand limit.
		 */
		intro: (agora: number, hand: number, limit: number) => string;
		/** Your draw from the Deck, such as "You draw Zeno of Elea from the Deck." */
		youDrawDeck: (card: string) => string;
		/** The Computer's draw from the Deck, whose Card you may not know. */
		computerDrawDeck: string;
		/** Your moves, such as "You play Zeno of Elea." */
		you: SaidMoves;
		/** The Computer's moves, such as "Computer plays Zeno of Elea." */
		computer: SaidMoves;
		/** The Card that refills an Agora slot, such as "Water joins the Agora." */
		refill: (card: string) => string;
		/** The scores, such as "Score: You 3, Computer 0." */
		scores: (you: number, computer: number) => string;
		/** How the game ended for you, said before the final scores. */
		result: Record<"win" | "lose" | "draw", string>;
		/** Names your Hand when T reads the table. */
		hand: string;
		/** An empty Hand, Agora or Area, when T reads the table. */
		empty: string;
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

/**
 * A School column's progress, such as "◆ 1/3": ◆ when the School Card is in
 * the Area, ◇ when it isn't. Kept on one line with a no-break space.
 */
const columnProgress = (hasSchool: boolean, philosophers: number, of: number) =>
	`${hasSchool ? "◆" : "◇"}\u00a0${philosophers}/${of}`;

/** The digit keys for a row of Cards, such as "1–3". */
const digitKeys = (count: number) => (count > 1 ? `1–${count}` : "1");

const versusStrings: Record<Language, VersusStrings> = {
	English: {
		online: {
			computer: "Opponent",
			room: "Online Room",
			thinking: "Opponent’s turn",
			title: "Versus an opponent online",
			computerArea: "Opponent’s Area",
			pending: "Sending your move…",
			rematch: {
				label: "Rematch",
				offered: "Rematch offered. Waiting for your opponent…",
				cancel: "Cancel",
				received: "Your opponent wants a rematch",
				accept: "Accept",
				decline: "Decline",
				declined: "Your opponent declined the rematch.",
				left: "Your opponent left the Room.",
			},
			heldUp: {
				reconnecting: "Reconnecting…",
				connectionLost:
					"Connection lost. The table is locked until you’re back.",
				opponentReconnecting: "Opponent reconnecting…",
				waiting: "Waiting for your opponent.",
				title: "Your opponent disconnected",
				body: "They may be on their way back. The game is saved, so you can wait as long as you like.",
				keepWaiting: "Keep waiting",
				endGame: "End game",
				opponentAwaited: "Waiting for your opponent to reconnect…",
			},
			instructions: {
				computer: "Your opponent is taking their turn. The table is locked.",
				combination: "Combination! Your turn passes to your opponent.",
			},
			ledger: { computerSide: (room) => `Opponent · ${room}` },
			say: {
				opening: "Versus an opponent in an online Room.",
				computerDrawDeck: "Opponent draws from the Deck.",
				computer: {
					drawAgora: (card) => `Opponent draws ${card} from the Agora.`,
					play: (card) => `Opponent plays ${card}.`,
					playNothing: "Opponent plays nothing.",
					discard: (card) => `Opponent discards ${card}.`,
				},
				scores: (you, opponent) => `Score: You ${you}, Opponent ${opponent}.`,
			},
		},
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
		leavePrompt: {
			title: "Leave this game?",
			computer:
				"This game against the Computer will end. You can't come back to it.",
			room: "Your opponent will be told that you left, and the game will end.",
			leaveGame: "Leave game",
			keepPlaying: "Keep playing",
		},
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
			combination: "Combination! Your turn passes to the Computer.",
		},
		playNothing: "Play nothing",
		enlargeHint: "Hover, hold or press E to enlarge a Card",
		view: {
			zoomIn: "Zoom in",
			zoomOut: "Zoom out",
			reset: "See the whole table",
			zoomHint: "Scroll or pinch to zoom in",
			panHint: "Drag the table to look around",
		},
		deckLeft: (count) => `Deck · ${count} left`,
		agora: "Agora",
		yourArea: "Your Area",
		computerArea: "Computer’s Area",
		discards: "Discards",
		setup: {
			eyebrow: "Versus",
			title: "Who will you play?",
			opponent: "Opponent",
			computer: {
				name: "The Computer",
				line: "Play right away, on this device",
			},
			friend: {
				name: "A friend online",
				line: "Send a link; they join by opening it",
			},
			difficulty: "Difficulty",
			hints: {
				easy: "Loose, friendly choices. Good for your first games.",
				normal: "Plays for points, with a little chance. A fair match.",
				hard: "Takes the Cards you need and builds whole Schools.",
			},
			fast: "Fast opponent",
			fastHint: "skip the Computer’s thinking pauses",
			firstRandom: "Who goes first is chosen at random.",
			start: "Start",
			startLabel: "Start the game",
			keys: "Enter to start · Tab moves between choices",
		},
		ledger: {
			eyebrow: (turns) =>
				`The ledger · ${turns} ${turns === 1 ? "turn" : "turns"} each`,
			win: "You win!",
			lose: "You lose",
			draw: "Draw",
			computerSide: (difficulty) => `Computer · ${difficulty}`,
			combinations: "Combinations",
			completeSchools: "Complete Schools",
			noneThisGame: "None this game",
			goingSecond: "Going second",
			compensation: "Bonus points",
			total: "Total",
			decidedBy: (mine, theirs) =>
				`decided by Combinations made, ${mine} to ${theirs}`,
			made: (count) =>
				`${count} ${count === 1 ? "Combination" : "Combinations"} made`,
			rematch: "Rematch",
			changeSettings: "Change settings",
			mainMenu: "Main menu",
			seeTable: "See the table",
			backToLedger: "Back to the ledger",
		},
		reasons: {
			founded: (philosopher, school) => `${philosopher} founded the ${school}`,
			belongs: (philosopher, school) =>
				`${philosopher} belongs to the ${school}`,
			held: (philosopher, idea) => `${philosopher} held “${idea}”`,
		},
		combinationFormed: (points) => `Combination · +${points}`,
		columnLabel: (school, hasSchool, philosophers, of) =>
			`${school.replace(/ School$/, "")} ${columnProgress(hasSchool, philosophers, of)}`,
		history: {
			title: "History",
			subtitle: "Every Combination, newest first",
			empty: "No Combinations yet",
			turn: (turn, side) => `Turn ${turn} · ${side}`,
			tab: "History · H",
			open: "Open history (H)",
			close: "Close history",
		},
		say: {
			opening: "Versus the Computer.",
			intro: (agora, hand, limit) =>
				[
					"Score points with Combinations in your Area: a Philosopher with their School, or with an Idea they held.",
					"A School with all of its Philosophers earns a bonus at the end.",
					`Each turn, draw a Card, then play one into your Area or play nothing. If your Hand holds more than ${limit} Cards, discard one.`,
					"The game ends once there is nothing left to draw.",
					`Keys: D draws from the Deck and ${digitKeys(agora)} from the Agora. ${digitKeys(hand)} picks a Card in your Hand, Enter plays it and P plays nothing.`,
					"T reads the table aloud, and ? lists every key.",
				].join(" "),
			youDrawDeck: (card) => `You draw ${card} from the Deck.`,
			computerDrawDeck: "Computer draws from the Deck.",
			you: {
				drawAgora: (card) => `You draw ${card} from the Agora.`,
				play: (card) => `You play ${card}.`,
				playNothing: "You play nothing.",
				discard: (card) => `You discard ${card}.`,
			},
			computer: {
				drawAgora: (card) => `Computer draws ${card} from the Agora.`,
				play: (card) => `Computer plays ${card}.`,
				playNothing: "Computer plays nothing.",
				discard: (card) => `Computer discards ${card}.`,
			},
			refill: (card) => `${card} joins the Agora.`,
			scores: (you, computer) => `Score: You ${you}, Computer ${computer}.`,
			result: { win: "You win!", lose: "You lose.", draw: "It’s a draw." },
			hand: "Your Hand",
			empty: "empty",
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
				["H", "History"],
				["← →", "The Card before or after, when enlarged"],
				["+ −", "Zoom in or out"],
				["0", "See the whole table"],
				["T", "Read the table aloud"],
				["?", "This sheet"],
				["Esc", "Close or go back"],
			],
		},
	},
	Portuguese: {
		online: {
			computer: "Adversário",
			room: "Sala online",
			thinking: "Vez do adversário",
			title: "Contra um adversário online",
			computerArea: "Área do adversário",
			pending: "Enviando sua jogada…",
			rematch: {
				label: "Revanche",
				offered: "Revanche proposta. Aguardando resposta…",
				cancel: "Cancelar",
				received: "Seu adversário quer uma revanche",
				accept: "Aceitar",
				decline: "Recusar",
				declined: "Seu adversário recusou a revanche.",
				left: "Seu adversário saiu da Sala.",
			},
			heldUp: {
				reconnecting: "Reconectando…",
				connectionLost:
					"Conexão perdida. A mesa fica bloqueada até você voltar.",
				opponentReconnecting: "Adversário reconectando…",
				waiting: "Aguardando seu adversário.",
				title: "Seu adversário se desconectou",
				body: "Talvez a conexão volte logo. O jogo está salvo, então você pode esperar o quanto quiser.",
				keepWaiting: "Continuar esperando",
				endGame: "Encerrar jogo",
				opponentAwaited: "Aguardando a reconexão do adversário…",
			},
			instructions: {
				computer: "Seu adversário está jogando. A mesa está bloqueada.",
				combination: "Combinação! A vez passa para o seu adversário.",
			},
			ledger: { computerSide: (room) => `Adversário · ${room}` },
			say: {
				opening: "Contra um adversário em uma Sala online.",
				computerDrawDeck: "Seu adversário compra do Baralho.",
				computer: {
					drawAgora: (card) => `Seu adversário compra ${card} da Ágora.`,
					play: (card) => `Seu adversário joga ${card}.`,
					playNothing: "Seu adversário não joga nada.",
					discard: (card) => `Seu adversário descarta ${card}.`,
				},
				scores: (you, opponent) =>
					`Placar: Você ${you}, Adversário ${opponent}.`,
			},
		},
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
		leavePrompt: {
			title: "Sair deste jogo?",
			computer:
				"Este jogo contra o Computador vai terminar. Não poderás voltar a ele.",
			room: "O teu adversário será avisado de que saíste e o jogo vai terminar.",
			leaveGame: "Sair do jogo",
			keepPlaying: "Continuar a jogar",
		},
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
			combination: "Combinação! A vez passa para o Computador.",
		},
		playNothing: "Não jogar nada",
		enlargeHint: "Passe o cursor, segure ou pressione E para ampliar uma Carta",
		view: {
			zoomIn: "Aproximar",
			zoomOut: "Afastar",
			reset: "Ver a mesa inteira",
			zoomHint: "Role ou faça pinça para aproximar",
			panHint: "Arraste a mesa para olhar ao redor",
		},
		deckLeft: (count) =>
			`Baralho · ${count} ${count === 1 ? "restante" : "restantes"}`,
		agora: "Ágora",
		yourArea: "Sua Área",
		computerArea: "Área do Computador",
		discards: "Descartes",
		setup: {
			eyebrow: "Versus",
			title: "Quem você vai enfrentar?",
			opponent: "Adversário",
			computer: {
				name: "O Computador",
				line: "Jogue agora, neste dispositivo",
			},
			friend: {
				name: "Um amigo online",
				line: "Envie um link; ele entra ao abri-lo",
			},
			difficulty: "Dificuldade",
			hints: {
				easy: "Escolhas soltas e amigáveis. Boas para as primeiras partidas.",
				normal: "Joga pelos pontos, com um pouco de sorte. Uma partida justa.",
				hard: "Pega as Cartas de que você precisa e monta Escolas inteiras.",
			},
			fast: "Adversário rápido",
			fastHint: "pular as pausas do Computador para pensar",
			firstRandom: "Quem começa é sorteado.",
			start: "Começar",
			startLabel: "Começar o jogo",
			keys: "Enter para começar · Tab passa entre as escolhas",
		},
		ledger: {
			eyebrow: (turns) =>
				`O placar · ${turns} ${turns === 1 ? "turno" : "turnos"} cada`,
			win: "Você venceu!",
			lose: "Você perdeu",
			draw: "Empate",
			computerSide: (difficulty) => `Computador · ${difficulty}`,
			combinations: "Combinações",
			completeSchools: "Escolas Completas",
			noneThisGame: "Nenhuma nesta partida",
			goingSecond: "Jogando em segundo",
			compensation: "Pontos de bônus",
			total: "Total",
			decidedBy: (mine, theirs) =>
				`decidido pelas Combinações feitas, ${mine} a ${theirs}`,
			made: (count) =>
				count === 1 ? "1 Combinação feita" : `${count} Combinações feitas`,
			rematch: "Revanche",
			changeSettings: "Mudar opções",
			mainMenu: "Menu principal",
			seeTable: "Ver a mesa",
			backToLedger: "Voltar ao placar",
		},
		reasons: {
			founded: (philosopher, school) => `${philosopher} fundou a ${school}`,
			belongs: (philosopher, school) => `${philosopher} pertence à ${school}`,
			held: (philosopher, idea) => `${philosopher} defendia “${idea}”`,
		},
		combinationFormed: (points) => `Combinação · +${points}`,
		columnLabel: (school, hasSchool, philosophers, of) =>
			`${school.replace(/^Escola /, "")} ${columnProgress(hasSchool, philosophers, of)}`,
		history: {
			title: "Histórico",
			subtitle: "Todas as Combinações, da mais recente",
			empty: "Nenhuma Combinação ainda",
			turn: (turn, side) => `Turno ${turn} · ${side}`,
			tab: "Histórico · H",
			open: "Abrir o histórico (H)",
			close: "Fechar o histórico",
		},
		say: {
			opening: "Contra o Computador.",
			intro: (agora, hand, limit) =>
				[
					"Marque pontos com Combinações na sua Área: um Filósofo com a sua Escola, ou com uma Ideia que defendeu.",
					"Uma Escola com todos os seus Filósofos ganha um bônus no final.",
					`A cada turno, compre uma Carta e depois jogue uma na sua Área ou não jogue nada. Se a sua Mão tiver mais de ${limit} Cartas, descarte uma.`,
					"A partida termina quando não houver mais nada para comprar.",
					`Teclas: D compra do Baralho e ${digitKeys(agora)} da Ágora. ${digitKeys(hand)} escolhe uma Carta da sua Mão, Enter a joga e P não joga nada.`,
					"T lê a mesa em voz alta, e ? lista todas as teclas.",
				].join(" "),
			youDrawDeck: (card) => `Você compra ${card} do Baralho.`,
			computerDrawDeck: "O Computador compra do Baralho.",
			you: {
				drawAgora: (card) => `Você compra ${card} da Ágora.`,
				play: (card) => `Você joga ${card}.`,
				playNothing: "Você não joga nada.",
				discard: (card) => `Você descarta ${card}.`,
			},
			computer: {
				drawAgora: (card) => `O Computador compra ${card} da Ágora.`,
				play: (card) => `O Computador joga ${card}.`,
				playNothing: "O Computador não joga nada.",
				discard: (card) => `O Computador descarta ${card}.`,
			},
			refill: (card) => `${card} entra na Ágora.`,
			scores: (you, computer) => `Placar: Você ${you}, Computador ${computer}.`,
			result: { win: "Você venceu!", lose: "Você perdeu.", draw: "Empate." },
			hand: "Sua Mão",
			empty: "vazia",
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
				["H", "Histórico"],
				["← →", "A Carta anterior ou seguinte, quando ampliada"],
				["+ −", "Aproximar ou afastar"],
				["0", "Ver a mesa inteira"],
				["T", "Ler a mesa em voz alta"],
				["?", "Esta folha"],
				["Esc", "Fechar ou voltar"],
			],
		},
	},
	Spanish: {
		online: {
			computer: "Rival",
			room: "Sala en línea",
			thinking: "Turno de tu rival",
			title: "Contra un rival en línea",
			computerArea: "Área de tu rival",
			pending: "Enviando tu jugada…",
			rematch: {
				label: "Revancha",
				offered: "Revancha propuesta. Esperando respuesta…",
				cancel: "Cancelar",
				received: "Tu rival quiere la revancha",
				accept: "Aceptar",
				decline: "Rechazar",
				declined: "Tu rival rechazó la revancha.",
				left: "Tu rival salió de la Sala.",
			},
			heldUp: {
				reconnecting: "Reconectando…",
				connectionLost:
					"Conexión perdida. La mesa queda bloqueada hasta que vuelvas.",
				opponentReconnecting: "Tu rival se está reconectando…",
				waiting: "Esperando a tu rival.",
				title: "Tu rival se desconectó",
				body: "Quizá vuelva enseguida. La partida está guardada, así que puedes esperar todo lo que quieras.",
				keepWaiting: "Seguir esperando",
				endGame: "Terminar partida",
				opponentAwaited: "Esperando a que tu rival se reconecte…",
			},
			instructions: {
				computer: "Tu rival está jugando. La mesa está bloqueada.",
				combination: "¡Combinación! El turno pasa a tu rival.",
			},
			ledger: { computerSide: (room) => `Rival · ${room}` },
			say: {
				opening: "Contra un rival en una Sala en línea.",
				computerDrawDeck: "Tu rival roba del Mazo.",
				computer: {
					drawAgora: (card) => `Tu rival roba ${card} del Ágora.`,
					play: (card) => `Tu rival juega ${card}.`,
					playNothing: "Tu rival no juega nada.",
					discard: (card) => `Tu rival descarta ${card}.`,
				},
				scores: (you, opponent) => `Puntuación: Tú ${you}, Rival ${opponent}.`,
			},
		},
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
		leavePrompt: {
			title: "¿Salir de esta partida?",
			computer:
				"Esta partida contra la Computadora terminará. No podrás volver a ella.",
			room: "Se avisará a tu rival de que te has ido y la partida terminará.",
			leaveGame: "Salir de la partida",
			keepPlaying: "Seguir jugando",
		},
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
			combination: "¡Combinación! El turno pasa a la Computadora.",
		},
		playNothing: "No jugar nada",
		enlargeHint:
			"Pasa el cursor, mantén pulsado o pulsa E para ampliar una Carta",
		view: {
			zoomIn: "Acercar",
			zoomOut: "Alejar",
			reset: "Ver toda la mesa",
			zoomHint: "Desplaza o pellizca para acercar",
			panHint: "Arrastra la mesa para mirar alrededor",
		},
		deckLeft: (count) =>
			`Mazo · ${count} ${count === 1 ? "restante" : "restantes"}`,
		agora: "Ágora",
		yourArea: "Tu Área",
		computerArea: "Área de la Computadora",
		discards: "Descartes",
		setup: {
			eyebrow: "Versus",
			title: "¿Contra quién vas a jugar?",
			opponent: "Rival",
			computer: {
				name: "La Computadora",
				line: "Juega ya, en este dispositivo",
			},
			friend: {
				name: "Un amigo en línea",
				line: "Envía un enlace; entra al abrirlo",
			},
			difficulty: "Dificultad",
			hints: {
				easy: "Elecciones sueltas y amistosas. Buenas para tus primeras partidas.",
				normal: "Juega por los puntos, con algo de azar. Una partida justa.",
				hard: "Toma las Cartas que necesitas y construye Escuelas enteras.",
			},
			fast: "Rival rápido",
			fastHint: "saltar las pausas de la Computadora para pensar",
			firstRandom: "Quién empieza se sortea.",
			start: "Empezar",
			startLabel: "Empezar la partida",
			keys: "Enter para empezar · Tab pasa entre las opciones",
		},
		ledger: {
			eyebrow: (turns) =>
				`El marcador · ${turns} ${turns === 1 ? "turno" : "turnos"} cada uno`,
			win: "¡Ganaste!",
			lose: "Perdiste",
			draw: "Empate",
			computerSide: (difficulty) => `Computadora · ${difficulty}`,
			combinations: "Combinaciones",
			completeSchools: "Escuelas Completas",
			noneThisGame: "Ninguna en esta partida",
			goingSecond: "Jugando en segundo lugar",
			compensation: "Puntos extra",
			total: "Total",
			decidedBy: (mine, theirs) =>
				`lo decide el número de Combinaciones, ${mine} a ${theirs}`,
			made: (count) =>
				count === 1 ? "1 Combinación hecha" : `${count} Combinaciones hechas`,
			rematch: "Revancha",
			changeSettings: "Cambiar opciones",
			mainMenu: "Menú principal",
			seeTable: "Ver la mesa",
			backToLedger: "Volver al marcador",
		},
		reasons: {
			founded: (philosopher, school) => `${philosopher} fundó la ${school}`,
			belongs: (philosopher, school) =>
				`${philosopher} pertenece a la ${school}`,
			held: (philosopher, idea) => `${philosopher} sostenía “${idea}”`,
		},
		combinationFormed: (points) => `Combinación · +${points}`,
		columnLabel: (school, hasSchool, philosophers, of) =>
			`${school.replace(/^Escuela /, "")} ${columnProgress(hasSchool, philosophers, of)}`,
		history: {
			title: "Historial",
			subtitle: "Todas las Combinaciones, de la más reciente",
			empty: "Ninguna Combinación todavía",
			turn: (turn, side) => `Turno ${turn} · ${side}`,
			tab: "Historial · H",
			open: "Abrir el historial (H)",
			close: "Cerrar el historial",
		},
		say: {
			opening: "Contra la Computadora.",
			intro: (agora, hand, limit) =>
				[
					"Suma puntos con Combinaciones en tu Área: un Filósofo con su Escuela, o con una Idea que sostuvo.",
					"Una Escuela con todos sus Filósofos gana un bono al final.",
					`En cada turno, roba una Carta y luego juega una en tu Área o no juegues nada. Si tu Mano tiene más de ${limit} Cartas, descarta una.`,
					"La partida termina cuando no queda nada por robar.",
					`Teclas: D roba del Mazo y ${digitKeys(agora)} del Ágora. ${digitKeys(hand)} elige una Carta de tu Mano, Enter la juega y P no juega nada.`,
					"T lee la mesa en voz alta, y ? lista todas las teclas.",
				].join(" "),
			youDrawDeck: (card) => `Robas ${card} del Mazo.`,
			computerDrawDeck: "La Computadora roba del Mazo.",
			you: {
				drawAgora: (card) => `Robas ${card} del Ágora.`,
				play: (card) => `Juegas ${card}.`,
				playNothing: "No juegas nada.",
				discard: (card) => `Descartas ${card}.`,
			},
			computer: {
				drawAgora: (card) => `La Computadora roba ${card} del Ágora.`,
				play: (card) => `La Computadora juega ${card}.`,
				playNothing: "La Computadora no juega nada.",
				discard: (card) => `La Computadora descarta ${card}.`,
			},
			refill: (card) => `${card} entra en el Ágora.`,
			scores: (you, computer) =>
				`Puntuación: Tú ${you}, Computadora ${computer}.`,
			result: { win: "¡Ganaste!", lose: "Perdiste.", draw: "Empate." },
			hand: "Tu Mano",
			empty: "vacía",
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
				["H", "Historial"],
				["← →", "La Carta anterior o siguiente, cuando está ampliada"],
				["+ −", "Acercar o alejar"],
				["0", "Ver toda la mesa"],
				["T", "Leer la mesa en voz alta"],
				["?", "Esta hoja"],
				["Esc", "Cerrar o volver"],
			],
		},
	},
};

/**
 * Who sits across the table: the Computer at a difficulty, or a player in an
 * online Room.
 */
type Opponent =
	| { kind: "computer"; difficulty: Difficulty }
	| { kind: "online" };

/**
 * Versus mode's text for a table against this kind of opponent: in a Room,
 * the online opponent's words take the Computer's place.
 */
const tableStrings = (
	language: Language,
	opponent: Opponent["kind"],
): VersusStrings => {
	const strings = versusStrings[language];
	if (opponent === "computer") return strings;
	const { online } = strings;
	return {
		...strings,
		computer: online.computer,
		thinking: online.thinking,
		title: online.title,
		computerArea: online.computerArea,
		instructions: { ...strings.instructions, ...online.instructions },
		ledger: { ...strings.ledger, ...online.ledger },
		say: { ...strings.say, ...online.say },
	};
};

/**
 * The line under the opponent's name, such as "Normal" for the Computer or
 * "Online Room".
 */
const opponentLine = (language: Language, opponent: Opponent) => {
	const strings = versusStrings[language];
	return opponent.kind === "computer"
		? strings.difficulties[opponent.difficulty]
		: strings.online.room;
};

export { opponentLine, tableStrings, versusStrings };
export type { Opponent, VersusStrings };
