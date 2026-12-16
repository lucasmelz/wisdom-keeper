import type { Language } from "../cards";
import type { EndReason, Unreached } from "./session/status";

// Text of an online Room's own screens: the waiting page with the link and
// the state cards. The table's text is Versus mode's (`versus/strings.ts`,
// its `online` block). The English follows the design canvas; PT and ES are
// translated from it, with neutral words for the friend ("a outra pessoa",
// "la otra persona") as the Room states ticket (#16) decided. "Friend" names
// the other player before the game starts, "opponent" once it has.
//
// DRAFT, for review by a native speaker before release: all of PT and ES.

/** A centred card for one of the Room's states. */
type StateCard = {
	/** Small capitals above the title. */
	kicker: string;
	title: string;
	body?: string;
};

type RoomStrings = {
	/** Names a page that shows only a state card, for screen readers. */
	room: string;
	/** The pill at the top right of the waiting page. */
	mainMenu: string;
	/** A state card's button back to the start menu. */
	menu: string;
	/** On the Waiting page: the Host shares the Room's link. */
	waiting: {
		kicker: string;
		title: string;
		lead: string;
		/** Names the link's box for screen readers. */
		linkLabel: string;
		copy: string;
		/** Said once the link is copied. */
		copied: string;
		share: string;
		status: string;
		notes: string[];
		close: string;
	};
	/** Reaching the signalling server, and once that takes long. */
	connecting: StateCard & { stillTrying: string };
	joining: StateCard;
	/** A Guest that refreshed, until its table is back. */
	reconnecting: StateCard;
	roomNotFound: StateCard & { startOwn: string };
	couldNotConnect: {
		/** By who is out of reach. */
		cards: Record<Unreached, StateCard>;
		playComputer: string;
		tryAgain: string;
	};
	ended: {
		kicker: string;
		title: string;
		reasons: Record<EndReason, string>;
		newGame: string;
	};
	roomFull: StateCard & { startOwn: string };
	versionsDiffer: StateCard & { refresh: string };
	/** The Host opened its Room in another tab, which has it now. */
	openElsewhere: StateCard & { playHere: string };
};

const roomStrings: Record<Language, RoomStrings> = {
	English: {
		room: "Online Room",
		mainMenu: "Main Menu",
		menu: "Main menu",
		waiting: {
			kicker: "Versus · A friend online",
			title: "Invite your friend",
			lead: "Send them this link. The game starts as soon as they open it.",
			linkLabel: "Room link",
			copy: "Copy link",
			copied: "Link copied",
			share: "Share",
			status: "Waiting for your friend to open the link…",
			notes: [
				"Keep this tab open. You can wait as long as you like.",
				"Who goes first is chosen at random.",
				"No code to type: the link is all your friend needs.",
			],
			close: "Close the Room",
		},
		connecting: {
			kicker: "Versus · A friend online",
			title: "Connecting to the game server…",
			stillTrying: "Still trying. The server can be slow to answer.",
		},
		joining: { kicker: "Versus · A friend online", title: "Joining the Room…" },
		reconnecting: {
			kicker: "Versus · A friend online",
			title: "Reconnecting…",
		},
		roomNotFound: {
			kicker: "Versus · A friend online",
			title: "Room not found",
			body: "This link doesn’t lead to an open Room. It may have ended, or the link may be incomplete.",
			startOwn: "Start my own game",
		},
		couldNotConnect: {
			cards: {
				opponent: {
					kicker: "Couldn’t connect",
					title: "We couldn’t reach your friend",
					body: "Some networks block direct connections. Try another network, such as mobile data, or play the Computer meanwhile.",
				},
				server: {
					kicker: "Couldn’t connect",
					title: "We couldn’t reach the game server",
					body: "It didn’t answer. Check your connection or try another network, or play the Computer meanwhile.",
				},
			},
			playComputer: "Play the Computer",
			tryAgain: "Try again",
		},
		ended: {
			kicker: "Room ended",
			title: "The game has ended",
			reasons: {
				opponentEnded: "Your opponent ended the game.",
				opponentLost: "Your opponent couldn’t reconnect in time.",
				roomLost: "Your Room couldn’t be recovered after the refresh.",
			},
			newGame: "New game",
		},
		roomFull: {
			kicker: "Room full",
			title: "This Room is already in a game",
			body: "Two players are already playing here. You can open a Room of your own and invite someone.",
			startOwn: "Start my own game",
		},
		versionsDiffer: {
			kicker: "Versions differ",
			title: "Your versions differ",
			body: "You and your friend are on different versions of Wisdom Keeper. Refresh to get the latest, then open the link again.",
			refresh: "Refresh",
		},
		openElsewhere: {
			kicker: "Open elsewhere",
			title: "This Room is open in another tab",
			body: "The Room carries on there. Close this tab, or bring the Room back here.",
			playHere: "Play here",
		},
	},
	Portuguese: {
		room: "Sala Online",
		mainMenu: "Menu Principal",
		menu: "Menu principal",
		waiting: {
			kicker: "Versus · Alguém online",
			title: "Convide alguém",
			lead: "Envie este link. O jogo começa assim que ele for aberto.",
			linkLabel: "Link da Sala",
			copy: "Copiar link",
			copied: "Link copiado",
			share: "Compartilhar",
			status: "Aguardando a outra pessoa abrir o link…",
			notes: [
				"Mantenha esta aba aberta. Você pode esperar o quanto quiser.",
				"Quem começa é sorteado.",
				"Nenhum código para digitar: o link é tudo de que a outra pessoa precisa.",
			],
			close: "Fechar a Sala",
		},
		connecting: {
			kicker: "Versus · Alguém online",
			title: "Conectando ao servidor do jogo…",
			stillTrying: "Ainda tentando. O servidor pode demorar para responder.",
		},
		joining: { kicker: "Versus · Alguém online", title: "Entrando na Sala…" },
		reconnecting: { kicker: "Versus · Alguém online", title: "Reconectando…" },
		roomNotFound: {
			kicker: "Versus · Alguém online",
			title: "Sala não encontrada",
			body: "Este link não leva a uma Sala aberta. Ela pode ter terminado, ou o link pode estar incompleto.",
			startOwn: "Começar meu jogo",
		},
		couldNotConnect: {
			cards: {
				opponent: {
					kicker: "Não foi possível conectar",
					title: "Não conseguimos conectar vocês",
					body: "Algumas redes bloqueiam conexões diretas. Tente outra rede, como os dados móveis, ou jogue contra o Computador enquanto isso.",
				},
				server: {
					kicker: "Não foi possível conectar",
					title: "Não conseguimos acessar o servidor do jogo",
					body: "Ele não respondeu. Verifique sua conexão ou tente outra rede, ou jogue contra o Computador enquanto isso.",
				},
			},
			playComputer: "Jogar contra o Computador",
			tryAgain: "Tentar de novo",
		},
		ended: {
			kicker: "Sala encerrada",
			title: "O jogo terminou",
			reasons: {
				opponentEnded: "Seu adversário encerrou o jogo.",
				opponentLost: "Seu adversário não conseguiu reconectar a tempo.",
				roomLost: "Não foi possível recuperar sua Sala depois de atualizar.",
			},
			newGame: "Novo jogo",
		},
		roomFull: {
			kicker: "Sala cheia",
			title: "Esta Sala já está em jogo",
			body: "Já há duas pessoas jogando aqui. Você pode abrir sua própria Sala e convidar alguém.",
			startOwn: "Começar meu jogo",
		},
		versionsDiffer: {
			kicker: "Versões diferentes",
			title: "Suas versões são diferentes",
			body: "Vocês estão em versões diferentes do Wisdom Keeper. Atualize a página para obter a mais recente e abra o link de novo.",
			refresh: "Atualizar",
		},
		openElsewhere: {
			kicker: "Aberta em outra aba",
			title: "Esta Sala está aberta em outra aba",
			body: "A Sala continua por lá. Feche esta aba ou traga a Sala de volta para cá.",
			playHere: "Jogar aqui",
		},
	},
	Spanish: {
		room: "Sala en Línea",
		mainMenu: "Menú Principal",
		menu: "Menú principal",
		waiting: {
			kicker: "Versus · Alguien en línea",
			title: "Invita a alguien",
			lead: "Envía este enlace. La partida empieza en cuanto se abra.",
			linkLabel: "Enlace de la Sala",
			copy: "Copiar enlace",
			copied: "Enlace copiado",
			share: "Compartir",
			status: "Esperando a que la otra persona abra el enlace…",
			notes: [
				"Mantén esta pestaña abierta. Puedes esperar todo lo que quieras.",
				"Quién empieza se decide al azar.",
				"No hay código que escribir: el enlace es todo lo que la otra persona necesita.",
			],
			close: "Cerrar la Sala",
		},
		connecting: {
			kicker: "Versus · Alguien en línea",
			title: "Conectando con el servidor del juego…",
			stillTrying:
				"Seguimos intentándolo. El servidor puede tardar en responder.",
		},
		joining: {
			kicker: "Versus · Alguien en línea",
			title: "Entrando en la Sala…",
		},
		reconnecting: {
			kicker: "Versus · Alguien en línea",
			title: "Reconectando…",
		},
		roomNotFound: {
			kicker: "Versus · Alguien en línea",
			title: "Sala no encontrada",
			body: "Este enlace no lleva a una Sala abierta. Puede que haya terminado, o que el enlace esté incompleto.",
			startOwn: "Empezar mi partida",
		},
		couldNotConnect: {
			cards: {
				opponent: {
					kicker: "No se pudo conectar",
					title: "No pudimos conectarlos",
					body: "Algunas redes bloquean las conexiones directas. Prueba con otra red, como los datos móviles, o juega contra la Computadora mientras tanto.",
				},
				server: {
					kicker: "No se pudo conectar",
					title: "No pudimos acceder al servidor del juego",
					body: "No respondió. Revisa tu conexión o prueba con otra red, o juega contra la Computadora mientras tanto.",
				},
			},
			playComputer: "Jugar contra la Computadora",
			tryAgain: "Reintentar",
		},
		ended: {
			kicker: "Sala terminada",
			title: "La partida terminó",
			reasons: {
				opponentEnded: "Tu rival terminó la partida.",
				opponentLost: "Tu rival no pudo reconectarse a tiempo.",
				roomLost: "No se pudo recuperar tu Sala tras recargar.",
			},
			newGame: "Nueva partida",
		},
		roomFull: {
			kicker: "Sala llena",
			title: "Esta Sala ya está en juego",
			body: "Ya hay dos personas jugando aquí. Puedes abrir tu propia Sala e invitar a alguien.",
			startOwn: "Empezar mi partida",
		},
		versionsDiffer: {
			kicker: "Versiones distintas",
			title: "Las versiones no coinciden",
			body: "Ustedes están en versiones distintas de Wisdom Keeper. Recarga la página para obtener la más reciente y vuelve a abrir el enlace.",
			refresh: "Recargar",
		},
		openElsewhere: {
			kicker: "Abierta en otra pestaña",
			title: "Esta Sala está abierta en otra pestaña",
			body: "La Sala continúa allí. Cierra esta pestaña o trae la Sala de vuelta aquí.",
			playHere: "Jugar aquí",
		},
	},
};

export { roomStrings };
export type { RoomStrings, StateCard };
