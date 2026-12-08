import type { Language } from "../types/types";

type LanguageOption = {
	id: Language;
	value: string;
};

const getLanguageOptions = (currentLanguage: Language): LanguageOption[] => {
	switch (currentLanguage) {
		case "English": {
			return [
				{ id: "English", value: "English" },
				{ id: "Portuguese", value: "Portuguese" },
				{ id: "Spanish", value: "Spanish" },
			];
		}
		case "Portuguese": {
			return [
				{ id: "English", value: "Inglês" },
				{ id: "Portuguese", value: "Português" },
				{ id: "Spanish", value: "Espanhol" },
			];
		}
		case "Spanish": {
			return [
				{ id: "English", value: "Inglés" },
				{ id: "Portuguese", value: "Portugués" },
				{ id: "Spanish", value: "Español" },
			];
		}
	}
};

export { getLanguageOptions };
