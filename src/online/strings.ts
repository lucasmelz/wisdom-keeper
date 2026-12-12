import type { Language } from "../cards";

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
	connecting: StateCard;
	joining: StateCard;
	roomFull: StateCard & { startOwn: string };
	versionsDiffer: StateCard & { refresh: string };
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
		},
		joining: { kicker: "Versus · A friend online", title: "Joining the Room…" },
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
		},
		joining: { kicker: "Versus · Alguém online", title: "Entrando na Sala…" },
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
		},
		joining: {
			kicker: "Versus · Alguien en línea",
			title: "Entrando en la Sala…",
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
	},
};

export { roomStrings };
export type { RoomStrings, StateCard };
