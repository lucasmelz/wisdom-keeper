import type { Language } from "../types/types";

const getExitCaption = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Sair";
		}
		case "Spanish": {
			return "Salir";
		}
		default: {
			return "Exit";
		}
	}
};

const getSoundsCaption = (language: Language) => {
	switch (language) {
		case "Portuguese": {
			return "Sons";
		}
		case "Spanish": {
			return "Sonidos";
		}
		default: {
			return "Sounds";
		}
	}
};

const getMusicCaption = (language: Language) => {
	switch (language) {
		case "English": {
			return "Music";
		}
		default: {
			return "Música";
		}
	}
};

export { getExitCaption, getSoundsCaption, getMusicCaption };
