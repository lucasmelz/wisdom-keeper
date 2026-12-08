import { quizzes as englishQuizzes } from "../data/english/quizzes";
import { quizzes as portugueseQuizzes } from "../data/portuguese/quizzes";
import { quizzes as spanishQuizzes } from "../data/spanish/quizzes";
import type { Language } from "../types/types";

const getQuizzes = (language: Language) => {
	switch (language) {
		case "English": {
			return englishQuizzes;
		}
		case "Portuguese": {
			return portugueseQuizzes;
		}
		case "Spanish": {
			return spanishQuizzes;
		}
	}
};

export { getQuizzes };
