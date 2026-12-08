import { useMemo, useState } from "react";
import React from "react";
import { useSettings } from "../app/settings";
import {
	getAcceptPenaltyCaption,
	getCorrectAnswerCaption,
	getSubmitAnswerCaption,
	getTakeQuizCaption,
	getTimelineWarningCaption,
	getWrongAnswerCaption,
} from "../data/penaltyPopupTranslations";
import { useGameState } from "../hooks/useGameState";
import { PenaltyParagraph } from "./PenaltyParagraph";

const PenaltyPopup = () => {
	const {
		penaltyPopupState,
		setPenaltyPopupState,
		year,
		decrementYearBy,
		setDecrementYearBy,
		quizzes,
		setQuizzes,
		decrementQuizzesLeft,
		quizzesLeft,
	} = useGameState();
	const language = useSettings((settings) => settings.language);
	const soundEffects = useSettings((settings) => settings.soundEffects);

	const [activeQuiz, setActiveQuiz] = useState<{
		question: string;
		options: string[];
		correctAnswer: number;
	} | null>(null);

	const [selectedAnswer, setSelectedAnswer] = useState<number>(0);
	const [showResult, setShowResult] = useState(false);

	const rightAnswerSoundEffect = useMemo(
		() => new Audio("assets/sounds/rightanswer.mp3"),
		[],
	);

	const handleTakeQuiz = () => {
		// Filter unanswered quizzes
		const unansweredQuizzes = quizzes.filter((quiz) => !quiz.isAnswered);

		if (unansweredQuizzes.length > 0) {
			// Select random quiz
			const randomQuiz =
				unansweredQuizzes[Math.floor(Math.random() * unansweredQuizzes.length)];
			decrementQuizzesLeft();
			setActiveQuiz(randomQuiz);
		}
	};

	const handleAnswerSubmit = () => {
		if (!activeQuiz) return;

		setShowResult(true);

		// Mark quiz as answered
		setQuizzes(
			quizzes.map((quiz) =>
				quiz.question === activeQuiz.question
					? { ...quiz, isAnswered: true }
					: quiz,
			),
		);

		if (selectedAnswer === activeQuiz.correctAnswer) {
			// Correct answer - prevent penalty
			if (soundEffects) {
				rightAnswerSoundEffect.play();
			}
			setTimeout(() => {
				setPenaltyPopupState({ philosophers: [], show: false });
			}, 2000);
		} else {
			// Wrong answer - apply penalty
			setTimeout(() => {
				setDecrementYearBy(
					decrementYearBy + penaltyPopupState.philosophers.length,
				);
				setPenaltyPopupState({ philosophers: [], show: false });
			}, 2000);
		}
	};

	return (
		<div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 text-black">
			<div
				className="p-6 rounded-lg max-w-2xl bg-cover text-lg"
				style={{ backgroundImage: 'url("assets/popupbackground.jpeg")' }}
			>
				{!activeQuiz ? (
					<div className="px-6">
						<h2 className="text-2xl font-bold mb-6 text-center">
							{getTimelineWarningCaption(language)}
						</h2>
						<PenaltyParagraph
							language={language}
							philosophers={penaltyPopupState.philosophers}
							quizzesLeft={quizzesLeft}
							year={year}
						/>
						<div className="flex justify-center gap-4">
							<button
								type="button"
								onClick={() => {
									setDecrementYearBy(
										decrementYearBy + penaltyPopupState.philosophers.length,
									);
									setPenaltyPopupState({ philosophers: [], show: false });
								}}
								className="px-4 py-2 w-54 bg-red-600 text-white rounded hover:bg-red-700 font-semibold cursor-pointer"
							>
								{getAcceptPenaltyCaption(language)}
							</button>
							<button
								type="button"
								onClick={handleTakeQuiz}
								className="px-4 py-2 w-54 bg-green-600 text-white rounded hover:bg-green-700 font-semibold cursor-pointer"
							>
								{getTakeQuizCaption(language)}
							</button>
						</div>
					</div>
				) : (
					<div className="px-6">
						<h2 className="text-2xl font-bold mb-6 text-center">Quiz</h2>
						<p className="mb-6 text-xl">{activeQuiz.question}</p>
						<div className="space-y-2 mb-6 text-xl">
							{activeQuiz.options.map((option, index) => (
								<div key={option} className="flex items-center">
									<input
										type="radio"
										id={option}
										name="quiz-answer"
										value={option}
										onChange={() => setSelectedAnswer(index)}
										disabled={showResult}
										className="mr-2"
										checked={index === selectedAnswer}
									/>
									<label htmlFor={option}>{option}</label>
								</div>
							))}
						</div>
						{showResult && (
							<p
								className={`mb-4 text-center font-medium text-xl ${selectedAnswer === activeQuiz.correctAnswer ? "text-green-600" : "text-red-600"}`}
							>
								{selectedAnswer === activeQuiz.correctAnswer
									? getCorrectAnswerCaption(language)
									: getWrongAnswerCaption(language)}
							</p>
						)}
						{!showResult && (
							<div className="flex justify-center">
								<button
									type="button"
									onClick={handleAnswerSubmit}
									className={
										"px-4 py-2 rounded font-semibold bg-blue-500 text-white hover:bg-blue-600 cursor-pointer"
									}
								>
									{getSubmitAnswerCaption(language)}
								</button>
							</div>
						)}
					</div>
				)}
			</div>
		</div>
	);
};

export { PenaltyPopup };
