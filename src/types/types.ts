import type { Mesh, Vector3 } from "three";

type CardsCommonProps = {
	name: string;
	description: string;
	image: string;
	backgroundImage?: string;
	backgroundColor?: string;
	fontColor?: string;
};

type Philosopher = {
	school: string;
} & CardsCommonProps;

type School = {
	founder: string;
	philosophers: string[];
} & CardsCommonProps;

type Idea = {
	philosophers: string[];
	school: string;
} & CardsCommonProps;

type CardPhase =
	| "deck"
	| "center-back"
	| "presenting"
	| "hand"
	| "dragging"
	| "dropped"
	| "removed";

type CardState = {
	position: Vector;
	rotation: Vector;
	isFlipped: boolean;
	topCard: boolean;
	scale: number;
	handIndex: number;
	phase: CardPhase;
	carouselRotation: number;
	setCarouselRotation: (rotation: number | ((prev: number) => number)) => void;
	droppingSound: HTMLAudioElement;
	drawingSound: HTMLAudioElement;
	gameOverSound: HTMLAudioElement;
	victorySound: HTMLAudioElement;
} & (Philosopher | Idea | School);

type Connection = {
	cards: string[];
	points: Vector3[];
	isActive: boolean;
};

type Slot = {
	name: string;
	position: [number, number, number];
	backgroundImage: string;
	fontColor: string;
};

type Quiz = {
	question: string;
	options: string[];
	correctAnswer: number;
	isAnswered: boolean;
};

type PenaltyPopupState = {
	show: boolean;
	philosophers: string[];
};

type Settings = {
	playMusic: boolean;
	playSoundEffects: boolean;
};

type Scene = "start" | "game" | "settings" | "languages";

type Language = "Portuguese" | "Spanish" | "English";

type GameState = {
	gameOver: boolean;
	victory: boolean;
	setVictory: (victory: boolean) => void;
	setGameOver: (gameOver: boolean) => void;
	hasSeenRules: boolean;
	setHasSeenRules: (hasSeenRules: boolean) => void;
	language: Language;
	setLanguage: (l: Language) => void;
	isReady: boolean;
	setIsReady: (ready: boolean) => void;
	isGameLoading: boolean;
	setIsGameLoading: (loading: boolean) => void;
	scene: Scene;
	setScene: (scene: Scene) => void;
	settings: Settings;
	setSettings: (settings: Settings) => void;
	year: number;
	decrementYearBy: number;
	setDecrementYearBy: (number: number) => void;
	chronology: Record<number, string[]>;
	setChronology: (newChronology: Record<number, string[]>) => void;
	deck: CardState[];
	setNewDeck: (cards: CardState[]) => void;
	dependencies: Record<string, string[]>;
	setDependencies: (dependencies: Record<string, string[]>) => void;
	placedCards: string[];
	connections: Connection[];
	setConnections: (connections: Connection[]) => void;
	quizzes: Quiz[];
	setQuizzes: (quizzes: Quiz[]) => void;
	quizzesLeft: number;
	decrementQuizzesLeft: () => void;
	penaltyPopupState: PenaltyPopupState;
	setPenaltyPopupState: (state: PenaltyPopupState) => void;
	handCount: number;
	blockDraw: boolean;
	setBlockDraw: (block: boolean) => void;
	drawCard: (cardName: string) => void;
	dragState: DragState;
	boardState: (string | null)[];
	hoveredSlot: string | undefined;
	slotsRefs: Map<number, Mesh>;
	setSlotRef: (index: number, ref: Mesh | null) => void;
	setHoveredSlot: (slotName: string | undefined) => void;
	startDragging: (cardName: string) => void;
	stopDragging: () => void;
	placeCardOnBoard: (slotIndex: number, cardName: string) => void;
	resetGameState: (restart?: boolean) => void;
	cardPopupState: {
		show: boolean;
		card: CardState | null;
		backgroundImage: string;
	};
	showCardPopup: (card: CardState, backgroundImage: string) => void;
	hideCardPopup: () => void;
};

type DragState = {
	dragPosition: [number, number, number];
	isDragging: boolean;
	draggedCard: string | null;
	isPlacingCard: boolean;
};

type Vector = [number, number, number];

export type {
	Philosopher,
	School,
	Idea,
	Vector,
	CardState,
	Connection,
	Quiz,
	CardPhase,
	GameState,
	DragState,
	Slot,
	Language,
};
