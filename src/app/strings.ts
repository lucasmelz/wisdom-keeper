import type { Language } from "../cards";

// Text of the app shell (start menu, placeholders and the leave prompt). One
// dictionary per language, so a missing translation is a type error.

type ShellStrings = {
	clickToStart: string;
	subtitle: string;
	startGame: string;
	historicMode: string;
	versusComputer: string;
	playOnline: string;
	gallery: string;
	settings: string;
	changeLanguage: string;
	goBack: string;
	music: string;
	sounds: string;
	reduceMotion: string;
	languageNames: Record<Language, string>;
	comingSoon: string;
	mainMenu: string;
	room: string;
	leaveTitle: string;
	leaveBody: string;
	leave: string;
	keepPlaying: string;
	supportThisGame: string;
};

const shellStrings: Record<Language, ShellStrings> = {
	English: {
		clickToStart: "Click to Start",
		subtitle: "Ancient Greece",
		startGame: "Start Game",
		historicMode: "Historic Mode",
		versusComputer: "Versus the Computer",
		playOnline: "Play Online",
		gallery: "Gallery",
		settings: "Settings",
		changeLanguage: "Change Language",
		goBack: "Go back",
		music: "Music",
		sounds: "Sounds",
		reduceMotion: "Reduce Motion",
		languageNames: {
			English: "English",
			Portuguese: "Portuguese",
			Spanish: "Spanish",
		},
		comingSoon: "Coming soon",
		mainMenu: "Main Menu",
		room: "Online Room",
		leaveTitle: "Leave this game?",
		leaveBody: "Your progress in this game will be lost.",
		leave: "Leave",
		keepPlaying: "Keep playing",
		supportThisGame: "Support this game: buy me a coffee.",
	},
	Portuguese: {
		clickToStart: "Clique para Começar",
		subtitle: "Grécia Antiga",
		startGame: "Iniciar Jogo",
		historicMode: "Modo Histórico",
		versusComputer: "Contra o Computador",
		playOnline: "Jogar Online",
		gallery: "Galeria",
		settings: "Configurações",
		changeLanguage: "Mudar Língua",
		goBack: "Voltar",
		music: "Música",
		sounds: "Sons",
		reduceMotion: "Reduzir Movimento",
		languageNames: {
			English: "Inglês",
			Portuguese: "Português",
			Spanish: "Espanhol",
		},
		comingSoon: "Em breve",
		mainMenu: "Menu Principal",
		room: "Sala Online",
		leaveTitle: "Sair deste jogo?",
		leaveBody: "Seu progresso neste jogo será perdido.",
		leave: "Sair",
		keepPlaying: "Continuar jogando",
		supportThisGame: "Apoie este jogo: me pague um café.",
	},
	Spanish: {
		clickToStart: "Haz Clic para Empezar",
		subtitle: "Grecia Antigua",
		startGame: "Empezar el Juego",
		historicMode: "Modo Histórico",
		versusComputer: "Contra la Computadora",
		playOnline: "Jugar en Línea",
		gallery: "Galería",
		settings: "Configuración",
		changeLanguage: "Cambiar idioma",
		goBack: "Volver",
		music: "Música",
		sounds: "Sonidos",
		reduceMotion: "Reducir Movimiento",
		languageNames: {
			English: "Inglés",
			Portuguese: "Portugués",
			Spanish: "Español",
		},
		comingSoon: "Próximamente",
		mainMenu: "Menú Principal",
		room: "Sala en Línea",
		leaveTitle: "¿Salir de esta partida?",
		leaveBody: "Se perderá tu progreso en esta partida.",
		leave: "Salir",
		keepPlaying: "Seguir jugando",
		supportThisGame: "Apoya este juego: invítame un café.",
	},
};

export { shellStrings };
export type { ShellStrings };
