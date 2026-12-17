import type { Language } from "../cards";

// Text of the Settings menu at the top right of the Gallery, the Versus setup
// and the Room's waiting page. One dictionary per language, so a missing
// translation is a type error.

type SettingsStrings = {
	settings: string;
	/** Leads back to the start menu at `#/`. */
	initialMenu: string;
	language: string;
	soundEffects: string;
	music: string;
	reduceMotion: string;
};

const settingsStrings: Record<Language, SettingsStrings> = {
	English: {
		settings: "Settings",
		initialMenu: "Initial menu",
		language: "Language",
		soundEffects: "Sound effects",
		music: "Music",
		reduceMotion: "Reduce motion",
	},
	Portuguese: {
		settings: "Definições",
		initialMenu: "Menu inicial",
		language: "Idioma",
		soundEffects: "Efeitos sonoros",
		music: "Música",
		reduceMotion: "Reduzir movimento",
	},
	Spanish: {
		settings: "Ajustes",
		initialMenu: "Menú inicial",
		language: "Idioma",
		soundEffects: "Efectos de sonido",
		music: "Música",
		reduceMotion: "Reducir movimiento",
	},
};

/** Each language as written in that language, in the order the menu lists them. */
const nativeLanguageNames: readonly (readonly [Language, string])[] = [
	["English", "English"],
	["Spanish", "Español"],
	["Portuguese", "Português"],
];

export { nativeLanguageNames, settingsStrings };
export type { SettingsStrings };
