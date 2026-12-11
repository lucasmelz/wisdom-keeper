import { createStore } from "zustand/vanilla";
import type { CardId } from "../cards";
import {
	type Difficulty,
	type GameEvent,
	type GameState,
	type Move,
	type PlayerView,
	type RulesConfig,
	type Seat,
	applyMove,
	chooseComputerMove,
	computerRng,
	createGame,
	defaultRules,
	legalMoves,
	playerView,
} from "../engine";

// One game against the Computer: the engine state plus what only the table
// needs (the lifted Card, the enlarged Card, the shortcuts sheet, the
// Computer's turn in progress). A new session is made each time the player
// enters `#/versus`, so a reload starts a new game.

/** How long the Computer's turn takes, in milliseconds. */
type Timing = {
	/** The Computer "thinks" for a time picked from this range. */
	think: [number, number];
	/** An Agora Card it is about to take glows this long first. */
	take: number;
	/** Between its draw, its play and its discard, so each Card can fly. */
	move: number;
};

const humanTiming: Timing = { think: [600, 1000], take: 450, move: 750 };

/** The Computer's turn, as the table shows it. */
type ComputerTurn = {
	/** True from the start of its turn to the end. */
	busy: boolean;
	/** The Agora slot of the Card it is taking, while that Card glows. */
	takes: number | null;
};

type SessionState = {
	difficulty: Difficulty;
	/** Your seat. */
	you: Seat;
	/** What you may know of the game. */
	view: PlayerView;
	/** What happened in the last move, for the table to animate. */
	events: GameEvent[];
	/** The lifted Hand Card (Play step) or the Card picked to go (Discard). */
	selected: CardId | null;
	/** The face-up Card shown enlarged. */
	enlarged: CardId | null;
	/** True while the shortcuts sheet is open. */
	help: boolean;
	computer: ComputerTurn;
};

type SessionActions = {
	/** Taps the Deck: draws from it on your Draw step. */
	drawDeck: () => void;
	/** Taps an Agora Card: draws it on your Draw step. */
	drawAgora: (slot: number) => void;
	/**
	 * Taps a Hand Card: lifts or picks it, and plays or discards it when it
	 * is already lifted or picked.
	 */
	tapHand: (card: CardId) => void;
	/** Taps your Area: plays the lifted Card. */
	tapArea: () => void;
	playNothing: () => void;
	/** Plays the lifted Card, or discards the picked one. */
	confirm: () => void;
	/** Enlarges a face-up Card, or puts it back with null. */
	enlarge: (card: CardId | null) => void;
	setHelp: (open: boolean) => void;
	/** Handles a key from the table's shortcuts; false when it isn't one. */
	pressKey: (key: string) => boolean;
	/**
	 * Starts the table: the Computer begins its turn if it is to act. Safe to
	 * call again after `dispose`.
	 */
	start: () => void;
	/** Stops the Computer's turn, for a session no longer shown. */
	dispose: () => void;
};

type Session = SessionState & SessionActions;

type SessionOptions = {
	seed: number;
	difficulty: Difficulty;
	rules?: RulesConfig;
	timing?: Timing;
};

/** True when the table takes your input: your turn, no Computer move under way. */
const yourMove = ({ view, you, computer }: SessionState) =>
	view.toAct === you && view.step !== "over" && !computer.busy;

const createSession = ({
	seed,
	difficulty,
	rules = defaultRules,
	timing = humanTiming,
}: SessionOptions) => {
	const you: Seat = 0;
	const opponent: Seat = 1;
	let game: GameState = createGame(seed, rules);
	let rng = computerRng(seed, opponent);
	const timers = new Set<ReturnType<typeof setTimeout>>();
	const later = (ms: number, run: () => void) => {
		const timer = setTimeout(() => {
			timers.delete(timer);
			run();
		}, ms);
		timers.add(timer);
	};

	const stop = () => {
		for (const timer of timers) clearTimeout(timer);
		timers.clear();
	};

	return createStore<Session>()((set, get) => {
		/** Applies a move and shows what you may know of the result. */
		const apply = (move: Move) => {
			const { state, events } = applyMove(game, move);
			game = state;
			set({
				view: playerView(game, you),
				events,
				selected: null,
				enlarged: null,
			});
		};

		/** Applies your move if it is legal now; ignores it otherwise. */
		const yours = (move: Move) => {
			if (!yourMove(get())) return;
			const legal = legalMoves(game).some(
				(option) => JSON.stringify(option) === JSON.stringify(move),
			);
			if (!legal) return;
			apply(move);
			if (game.toAct === opponent && game.step !== "over") computerTurn();
		};

		/** The Computer thinks, then draws, plays and discards, one by one. */
		const computerTurn = () => {
			set({ computer: { busy: true, takes: null } });
			const [min, max] = timing.think;
			later(min + Math.random() * (max - min), computerMove);
		};

		const computerMove = () => {
			const choice = chooseComputerMove(
				playerView(game, opponent),
				difficulty,
				rng,
			);
			rng = choice.rng;
			const { move } = choice;
			if (move.kind === "drawAgora") {
				set({ computer: { busy: true, takes: move.slot } });
				later(timing.take, () => {
					set({ computer: { busy: true, takes: null } });
					afterComputerMove(move);
				});
			} else {
				afterComputerMove(move);
			}
		};

		const afterComputerMove = (move: Move) => {
			apply(move);
			if (game.toAct === opponent && game.step !== "over") {
				later(timing.move, computerMove);
			} else {
				set({ computer: { busy: false, takes: null } });
			}
		};

		const handIndex = (key: string) => {
			const digit = Number(key);
			return Number.isInteger(digit) && digit >= 1 ? digit - 1 : null;
		};

		return {
			difficulty,
			you,
			view: playerView(game, you),
			events: [],
			selected: null,
			enlarged: null,
			help: false,
			computer: { busy: false, takes: null },

			drawDeck: () => yours({ seat: you, kind: "drawDeck" }),
			drawAgora: (slot) => yours({ seat: you, kind: "drawAgora", slot }),
			tapHand: (card) => {
				const state = get();
				const { step, hand } = state.view;
				if (!yourMove(state) || !hand.includes(card)) return;
				if (step !== "play" && step !== "discard") return;
				if (state.selected === card) get().confirm();
				else set({ selected: card });
			},
			tapArea: () => {
				const { selected, view } = get();
				if (view.step === "play" && selected !== null)
					yours({ seat: you, kind: "play", card: selected });
			},
			playNothing: () => yours({ seat: you, kind: "playNothing" }),
			confirm: () => {
				const { selected, view } = get();
				if (selected === null) return;
				if (view.step === "play")
					yours({ seat: you, kind: "play", card: selected });
				if (view.step === "discard")
					yours({ seat: you, kind: "discard", card: selected });
			},
			enlarge: (card) => set({ enlarged: card }),
			setHelp: (open) => set({ help: open }),

			pressKey: (key) => {
				const state = get();
				if (key === "?") {
					set({ help: !state.help, enlarged: null });
					return true;
				}
				if (key === "Escape") {
					if (state.enlarged !== null) set({ enlarged: null });
					else if (state.help) set({ help: false });
					else if (state.selected !== null) set({ selected: null });
					else return false;
					return true;
				}
				if (state.help) return false;
				const lower = key.toLowerCase();
				if (lower === "e") {
					const card = state.selected;
					set({ enlarged: state.enlarged === null ? card : null });
					return card !== null || state.enlarged !== null;
				}
				if (!yourMove(state)) return false;
				const { step, hand } = state.view;
				const index = handIndex(key);
				if (step === "draw") {
					if (lower === "d") state.drawDeck();
					else if (index !== null) state.drawAgora(index);
					else return false;
					return true;
				}
				if (lower === "p" && step === "play") {
					state.playNothing();
					return true;
				}
				if (key === "Enter") {
					state.confirm();
					return state.selected !== null;
				}
				const card = index === null ? undefined : hand[index];
				if (card === undefined) return false;
				set({ selected: card });
				return true;
			},

			start: () => {
				stop();
				if (game.toAct === opponent && game.step !== "over") computerTurn();
			},
			dispose: stop,
		};
	});
};

export { createSession, humanTiming, yourMove };
export type { ComputerTurn, Session, SessionOptions, SessionState, Timing };
