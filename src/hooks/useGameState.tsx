import type { Mesh } from "three";
import { create } from "zustand";
import { maxNumberOfQuizzes } from "../constants/maxNquizzes";
import { getChronology } from "../data/getChronology";
import { getConnections } from "../data/getConnections";
import { getDependencies } from "../data/getDependencies";
import { getQuizzes } from "../data/getQuizzes";
import type { GameState } from "../types/types";
import { createNewDeck } from "../utils/createNewDeck";

export const useGameState = create<GameState>((set) => ({
	gameOver: false,
	victory: false,
	setVictory: (victory) => {
		set((state) => ({
			...state,
			victory,
		}));
	},
	setGameOver: (gameOver) => {
		set((state) => ({
			...state,
			gameOver,
		}));
	},
	hasSeenRules: false,
	setHasSeenRules: (hasSeenRules) => {
		set((state) => ({
			...state,
			hasSeenRules,
		}));
	},
	isReady: false,
	language: "English",
	setLanguage: (language) => {
		set((state) => ({
			...state,
			language,
		}));
	},
	setIsReady: (isReady) => {
		set((state) => ({
			...state,
			isReady,
		}));
	},
	isGameLoading: true,
	setIsGameLoading: (loading) => {
		set((state) => ({
			...state,
			isGameLoading: loading,
		}));
	},
	settings: { playMusic: true, playSoundEffects: true },
	setSettings: (settings) => {
		set((state) => ({
			...state,
			settings,
		}));
	},
	scene: "start",
	setScene: (scene) => {
		set((state) => ({
			...state,
			scene,
		}));
	},
	year: 700,
	decrementYearBy: 10,
	setDecrementYearBy: (decrement) => {
		set((state) => ({
			...state,
			decrementYearBy: decrement,
		}));
	},
	chronology: getChronology("English"),
	setChronology: (newChronology) => {
		set((state) => ({
			...state,
			chronology: newChronology,
		}));
	},
	deck: createNewDeck("English"),
	dependencies: getDependencies("English"),
	setDependencies: (dependencies) => {
		set((state) => ({
			...state,
			dependencies,
		}));
	},
	setNewDeck: (deck) => {
		set((state) => ({
			...state,
			deck,
		}));
	},
	connections: getConnections("English"),
	setConnections: (connections) => {
		set((state) => ({
			...state,
			connections,
		}));
	},
	quizzes: getQuizzes("English"),
	setQuizzes: (quizzes) => {
		set((state) => ({
			...state,
			quizzes,
		}));
	},
	quizzesLeft: maxNumberOfQuizzes,
	decrementQuizzesLeft: () => {
		set((state) => ({
			...state,
			quizzesLeft: state.quizzesLeft - 1,
		}));
	},
	handCount: 0,
	penaltyPopupState: {
		show: false,
		philosophers: [],
	},
	setPenaltyPopupState: (penaltyPopupState) => {
		set((state) => ({
			...state,
			penaltyPopupState,
		}));
	},
	dragState: {
		dragPosition: [0, 0, 0],
		isDragging: false,
		draggedCard: null,
		isPlacingCard: false,
	},
	boardState: Array(9).fill(null),
	hoveredSlot: undefined,
	slotsRefs: new Map(),
	blockDraw: false,
	placedCards: [],
	setBlockDraw: (block: boolean) => {
		set((state) => ({
			...state,
			blockDraw: block,
		}));
	},
	setHoveredSlot: (slotName: string | undefined) => {
		set((state) => ({
			...state,
			hoveredSlot: slotName,
		}));
	},
	startDragging: (cardName: string) => {
		set((state) => ({
			...state,
			dragState: {
				...state.dragState,
				isDragging: true,
				draggedCard: cardName,
			},
		}));
	},
	stopDragging: () => {
		set((state) => ({
			...state,
			dragState: {
				dragPosition: [0, 0, 0],
				isDragging: false,
				draggedCard: null,
				isPlacingCard: false,
			},
		}));
	},
	placeCardOnBoard: (slotIndex: number, cardName: string) => {
		set((state) => {
			const newBoardState = [...state.boardState];
			newBoardState[slotIndex] = cardName;

			// Get cards that will remain in hand, sorted by their current index
			const cardsInHand = state.deck
				.filter((card) => card.handIndex !== -1 && card.name !== cardName)
				.sort((a, b) => a.handIndex - b.handIndex);

			// Create a map of card names to their new indices
			const newIndices = new Map(
				cardsInHand.map((card, index) => [card.name, index]),
			);

			let newConnections = 0;

			// Update connections array to activate valid connections
			const updatedConnections = state.connections.map((connection) => {
				if (connection.cards.includes(cardName)) {
					// Check if the other card in the connection is already placed
					const otherCard = connection.cards.find((card) => card !== cardName);
					// biome-ignore lint/style/noNonNullAssertion:
					if (state.placedCards.includes(otherCard!)) {
						newConnections++;
						return { ...connection, isActive: true };
					}
				}
				return connection;
			});

			return {
				...state,
				boardState: newBoardState,
				decrementYearBy: Math.max(state.decrementYearBy - newConnections, 1),
				handCount: state.handCount - 1,
				placedCards: [...state.placedCards, cardName],
				connections: updatedConnections,
				deck: state.deck.map((card) => {
					if (card.name === cardName) {
						return { ...card, handIndex: -1 };
					}
					if (card.handIndex !== -1) {
						// Assign new index based on the sorted order
						// biome-ignore lint/style/noNonNullAssertion: shut up Biome
						return { ...card, handIndex: newIndices.get(card.name)! };
					}
					return card;
				}),
				dragState: {
					...state.dragState,
					isPlacingCard: true,
				},
			};
		});
	},
	drawCard: (cardName: string) => {
		set((state) => {
			let { deck, handCount, year, decrementYearBy, ...rest } = state;

			const drawnCardIndex = deck.findIndex((card) => card.name === cardName);

			deck[drawnCardIndex] = {
				...deck[drawnCardIndex],
				topCard: false,
				handIndex: handCount,
				phase: "hand",
			};

			handCount = handCount + 1;

			deck[drawnCardIndex - 1].topCard = true;

			year -= decrementYearBy;

			return {
				deck,
				handCount,
				year,
				...rest,
			};
		});
	},
	setSlotRef: (index: number, ref: Mesh | null) => {
		set((state) => {
			const currentRef = state.slotsRefs.get(index);
			if (currentRef === ref) {
				return state;
			}

			const newRefs = new Map(state.slotsRefs);

			if (ref === null) {
				newRefs.delete(index);
			} else {
				newRefs.set(index, ref);
			}

			return newRefs === state.slotsRefs
				? state
				: { ...state, slotsRefs: newRefs };
		});
	},
	resetGameState: (restart?: boolean) => {
		set((state) => ({
			isReady: true,
			gameOver: false,
			victory: false,
			isGameLoading: false,
			settings: { ...state.settings },
			scene: restart ? "game" : "start",
			year: 700,
			decrementYearBy: 10,
			chronology: getChronology(state.language),
			deck: createNewDeck(state.language),
			connections: getConnections(state.language),
			quizzes: getQuizzes(state.language),
			quizzesLeft: maxNumberOfQuizzes,
			handCount: 0,
			penaltyPopupState: {
				show: false,
				philosophers: [],
			},
			dragState: {
				dragPosition: [0, 0, 0],
				isDragging: false,
				draggedCard: null,
				isPlacingCard: false,
			},
			boardState: Array(9).fill(null),
			hoveredSlot: undefined,
			slotsRefs: new Map(),
			blockDraw: false,
			placedCards: [],
		}));
	},
	cardPopupState: {
		show: false,
		card: null,
		backgroundImage: "",
	},
	showCardPopup: (card, backgroundImage) => {
		console.log("hi");
		set((state) => ({
			...state,
			cardPopupState: {
				show: true,
				card,
				backgroundImage,
			},
		}));
	},
	hideCardPopup: () => {
		set((state) => ({
			...state,
			cardPopupState: {
				show: false,
				card: null,
				backgroundImage: "",
			},
		}));
	},
}));
