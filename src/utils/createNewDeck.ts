import { deckPosition } from "../constants/positions";
import { getCards } from "../data/getCards";
import type { CardState, Language } from "../types/types";

const createNewDeck = (language: Language): CardState[] => {
	// Combine all arrays into one
	const combined = getCards(language);

	const cardStates: CardState[] = [];
	const drawingSound = new Audio("assets/sounds/drawing.mp3");
	const droppingSound = new Audio("assets/sounds/dropping-card.mp3");
	const gameOverSound = new Audio("assets/sounds/gameover.mp3");
	const victorySound = new Audio("assets/sounds/victory.mp3");

	// Fisher-Yates shuffle algorithm
	for (let i = combined.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[combined[i], combined[j]] = [combined[j], combined[i]];
	}

	combined.forEach((card, index) => {
		const cardState: CardState = {
			...card,
			isFlipped: false,
			position: [0, 0, deckPosition[2] + index * 0.001],
			rotation: [0, 0, 0],
			phase: "deck",
			scale: 1,
			topCard: index === combined.length - 1,
			handIndex: -1,
			carouselRotation: 0,
			setCarouselRotation: () => {},
			droppingSound,
			drawingSound,
			gameOverSound,
			victorySound,
		};
		cardStates.push(cardState);
	});

	return cardStates;
};

export { createNewDeck };
