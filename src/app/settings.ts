import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Language } from "../cards";

// Player settings shared by every mode, saved in localStorage so the app
// opens the way the player left it.

type Settings = {
	language: Language;
	music: boolean;
	soundEffects: boolean;
	/** The player's choice; null follows the OS `prefers-reduced-motion`. */
	reduceMotion: boolean | null;
};

type SettingsState = Settings & {
	setLanguage: (language: Language) => void;
	setMusic: (music: boolean) => void;
	setSoundEffects: (soundEffects: boolean) => void;
	setReduceMotion: (reduceMotion: boolean) => void;
};

const defaultSettings: Settings = {
	language: "English",
	music: true,
	soundEffects: true,
	reduceMotion: null,
};

const languages: readonly Language[] = ["English", "Portuguese", "Spanish"];

/** Keeps only the stored values that are still valid settings. */
const validSettings = (stored: unknown): Partial<Settings> => {
	if (typeof stored !== "object" || stored === null) return {};
	const { language, music, soundEffects, reduceMotion } = stored as Record<
		string,
		unknown
	>;
	return {
		...(languages.includes(language as Language)
			? { language: language as Language }
			: {}),
		...(typeof music === "boolean" ? { music } : {}),
		...(typeof soundEffects === "boolean" ? { soundEffects } : {}),
		...(typeof reduceMotion === "boolean" || reduceMotion === null
			? { reduceMotion }
			: {}),
	};
};

const useSettings = create<SettingsState>()(
	persist(
		(set) => ({
			...defaultSettings,
			setLanguage: (language) => set({ language }),
			setMusic: (music) => set({ music }),
			setSoundEffects: (soundEffects) => set({ soundEffects }),
			setReduceMotion: (reduceMotion) => set({ reduceMotion }),
		}),
		{
			name: "wisdom-keeper-settings",
			version: 2,
			// Version 1 saved Reduce motion as false until the player switched it
			// on, so a saved false may never have been the player's choice:
			// follow the OS for it instead.
			migrate: (stored, version) =>
				version < 2 &&
				typeof stored === "object" &&
				stored !== null &&
				(stored as Record<string, unknown>).reduceMotion === false
					? { ...stored, reduceMotion: null }
					: stored,
			partialize: ({ language, music, soundEffects, reduceMotion }) => ({
				language,
				music,
				soundEffects,
				reduceMotion,
			}),
			merge: (stored, current) => ({ ...current, ...validSettings(stored) }),
		},
	),
);

/** The `<html lang>` value for each language. */
const htmlLang: Record<Language, string> = {
	English: "en",
	Portuguese: "pt",
	Spanish: "es",
};

export { defaultSettings, htmlLang, languages, useSettings };
export type { Settings };
