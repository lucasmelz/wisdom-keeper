import type { Language } from "../types/types";

const getStartGameCaption = (currentLanguage: Language) => {
	switch (currentLanguage) {
		case "English": {
			return "Start Game";
		}
		case "Portuguese": {
			return "Iniciar Jogo";
		}
		case "Spanish": {
			return "Empezar el Juego";
		}
	}
};

const getAudioSettingsCaption = (currentLanguage: Language) => {
	switch (currentLanguage) {
		case "English": {
			return "Audio Settings";
		}
		case "Portuguese": {
			return "Configurações de Áudio";
		}
		case "Spanish": {
			return "Configuraciones de audio";
		}
	}
};

const getChangeLanguageCaption = (currentLanguage: Language) => {
	switch (currentLanguage) {
		case "English": {
			return "Change Language";
		}
		case "Portuguese": {
			return "Mudar Língua";
		}
		case "Spanish": {
			return "Cambiar idioma";
		}
	}
};

const getGoBackCaption = (currentLanguage: Language) => {
	switch (currentLanguage) {
		case "English": {
			return "Go back";
		}
		case "Portuguese": {
			return "Voltar";
		}
		case "Spanish": {
			return "Volver";
		}
	}
};

const getSubtitleCaption = (currentLanguage: Language) => {
	switch (currentLanguage) {
		case "English": {
			return "Ancient Greece";
		}
		case "Portuguese": {
			return "Grécia Antiga";
		}
		case "Spanish": {
			return "Grecia Antigua";
		}
	}
};

export {
	getStartGameCaption,
	getAudioSettingsCaption,
	getChangeLanguageCaption,
	getGoBackCaption,
	getSubtitleCaption,
};
