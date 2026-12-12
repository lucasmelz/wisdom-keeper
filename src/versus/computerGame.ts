import { createStore } from "zustand/vanilla";
import type { CardId } from "../cards";
import {
	type Difficulty,
	type GameEvent,
	type GameState,
	type Move,
	type PlayerView,
	type RngState,
	type RulesConfig,
	type ScoredCombination,
	type Seat,
	type Setup,
	applyMove,
	chooseComputerMove,
	computerRng,
	createGame,
	defaultRules,
	legalMoves,
	nextRandom,
	otherSeat,
	playerView,
} from "../engine";
import { type Sound, playSound as playSharedSound } from "../shared/sound";
import type { Said } from "./announce";
import type { DropZone } from "./layout";

// One game against the Computer: the engine state plus what only the table
// needs (the lifted Card, the enlarged Card, the shortcuts sheet, the history
// drawer, the Combinations just formed, the Computer's turn in progress). A
// new one is made each time the player enters `#/versus`, so a reload starts
// a new game.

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

/** A Fast opponent: no pauses at all, so the Computer plays at once. */
const fastTiming: Timing = { think: [0, 0], take: 0, move: 0 };

/**
 * How long a Combination stays on show (its line, glow, "+n" and the reason
 * banner) once it forms, in milliseconds. A Fast opponent doesn't shorten it.
 */
const combinationShowTime = 4000;

/** The live region keeps this many entries, the newest last. */
const saidKept = 20;

/**
 * The Combinations formed by one move (a Card can form several at once),
 * kept while the table shows them.
 */
type Formed = {
	/** Counts up with each move that forms any, to tell them apart. */
	id: number;
	seat: Seat;
	combinations: ScoredCombination[];
};

/** The Computer's turn, as the table shows it. */
type ComputerTurn = {
	/** True from the start of its turn to the end. */
	busy: boolean;
	/** The Agora slot of the Card it is taking, while that Card glows. */
	takes: number | null;
};

/** What is being dragged: the Deck, an Agora Card or one of your Hand. */
type DragSource =
	| { kind: "deck" }
	| { kind: "agora"; slot: number }
	| { kind: "hand"; card: CardId };

type ComputerGameState = {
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
	/** True while the history drawer is open. */
	history: boolean;
	/** The Combinations just formed, by either side, while they are shown. */
	formed: Formed | null;
	computer: ComputerTurn;
	/** What the live region has said for screen readers, oldest first. */
	said: Said[];
};

type ComputerGameActions = {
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
	setHistory: (open: boolean) => void;
	/**
	 * Where a drag can land now: your Hand to draw, your Area to play, the
	 * discard pile to discard. Null when it can't be dragged.
	 */
	dropTarget: (source: DragSource) => DropZone | null;
	/** Drops a drag on a zone: makes its move, and says whether it did. */
	drop: (source: DragSource, zone: DropZone | null) => boolean;
	/** Handles a key from the table's shortcuts; false when it isn't one. */
	pressKey: (key: string) => boolean;
	/**
	 * Starts the table: the Computer begins its turn if it is to act. Safe to
	 * call again after `dispose`.
	 */
	start: () => void;
	/** Stops the Computer's turn, for a game no longer shown. */
	dispose: () => void;
};

type ComputerGame = ComputerGameState & ComputerGameActions;

type ComputerGameOptions = {
	seed: number;
	difficulty: Difficulty;
	rules?: RulesConfig;
	timing?: Timing;
	/** A stacked deal in place of the seed's shuffle, for scripted games. */
	setup?: Setup;
	/** Plays a sound effect; the shared sound effects unless replaced. */
	playSound?: (sound: Sound) => void;
};

/**
 * The one sound for what a move did: the end of the game, else a
 * Combination, else a Card laid down, else a draw.
 */
const soundOf = (events: GameEvent[], you: Seat): Sound | null => {
	const has = (kind: GameEvent["kind"]) =>
		events.some((event) => event.kind === kind);
	const over = events.find((event) => event.kind === "gameOver");
	if (over) return over.result.winner === you ? "victory" : "gameover";
	if (has("combination")) return "combination";
	if (has("play") || has("discard")) return "drop";
	if (has("draw")) return "draw";
	return null;
};

/** Omit for each member of a union, keeping it a union. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
	? Omit<T, K>
	: never;

/** True on your Discard step, while you pick the Card that goes. */
const discarding = (view: PlayerView) =>
	view.toAct === view.seat && view.step === "discard";

/** True when the table takes your input: your turn, no Computer move under way. */
const yourMove = ({ view, you, computer }: ComputerGameState) =>
	view.toAct === you && view.step !== "over" && !computer.busy;

/**
 * Every face-up Card you can see, in the order E and the arrow keys step
 * through them: the Agora, your Hand, the two Areas, then the discards.
 */
const faceUpCards = (view: PlayerView): CardId[] => [
	...view.agora.filter((id): id is CardId => id !== null),
	...view.hand,
	...view.areas[view.seat],
	...view.areas[otherSeat(view.seat)],
	...view.discards,
];

const createComputerGame = ({
	seed,
	difficulty,
	rules = defaultRules,
	timing = humanTiming,
	setup,
	playSound = playSharedSound,
}: ComputerGameOptions) => {
	const you: Seat = 0;
	const opponent = otherSeat(you);
	let game: GameState = createGame(seed, rules, setup);
	let rng = computerRng(seed, opponent);
	// The think time comes from the seed too, so a game replays the same.
	let thinkRng: RngState = seed;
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

	const computerToAct = () => game.toAct === opponent && game.step !== "over";

	return createStore<ComputerGame>()((set, get) => {
		let saidCount = 0;
		/** Adds an entry to the live region, numbered so a repeat is read again. */
		const say = (entry: DistributiveOmit<Said, "id">) => {
			saidCount += 1;
			const said: Said = { ...entry, id: saidCount };
			set({ said: [...get().said, said].slice(-saidKept) });
		};

		/** Applies a move and shows what you may know of the result. */
		const apply = (move: Move) => {
			const { state, events } = applyMove(game, move);
			game = state;
			const sound = soundOf(events, you);
			if (sound) playSound(sound);
			const view = playerView(game, you);
			set({
				view,
				events,
				selected: null,
				enlarged: null,
				// The Discard card takes the drawer's place, as it takes the tab's.
				...(discarding(view) ? { history: false } : {}),
			});
			say({ kind: "move", events, view });
			showFormed(events);
		};

		let formedCount = 0;
		/** Shows the Combinations a move formed, then puts them away. */
		const showFormed = (events: GameEvent[]) => {
			const combinations = events.flatMap((event) =>
				event.kind === "combination" ? [event] : [],
			);
			const [first] = combinations;
			if (!first) return;
			formedCount += 1;
			const id = formedCount;
			set({
				formed: {
					id,
					seat: first.seat,
					combinations: combinations.map((event) => event.scored),
				},
			});
			later(combinationShowTime, () => {
				if (get().formed?.id === id) set({ formed: null });
			});
		};

		/**
		 * Applies your move if it is legal now, and says whether it was;
		 * ignores it otherwise.
		 */
		const yours = (move: Move): boolean => {
			if (!yourMove(get())) return false;
			const legal = legalMoves(game).some(
				(option) => JSON.stringify(option) === JSON.stringify(move),
			);
			if (!legal) return false;
			apply(move);
			if (computerToAct()) computerTurn();
			return true;
		};

		/** The Computer thinks, then draws, plays and discards, one by one. */
		const computerTurn = () => {
			set({ computer: { busy: true, takes: null } });
			const [min, max] = timing.think;
			const [random, next] = nextRandom(thinkRng);
			thinkRng = next;
			later(min + random * (max - min), computerMove);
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
			if (computerToAct()) {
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
			history: false,
			formed: null,
			computer: { busy: false, takes: null },
			said: [],

			drawDeck: () => {
				yours({ seat: you, kind: "drawDeck" });
			},
			drawAgora: (slot) => {
				yours({ seat: you, kind: "drawAgora", slot });
			},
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
			setHistory: (open) => set({ history: open }),

			dropTarget: (source) => {
				const state = get();
				if (!yourMove(state)) return null;
				const { step, hand, agora, deckSize, compensationDraw } = state.view;
				// A compensation draw takes from the Agora only.
				if (source.kind === "deck")
					return step === "draw" && deckSize > 0 && !compensationDraw
						? "hand"
						: null;
				if (source.kind === "agora")
					return step === "draw" && agora[source.slot] != null ? "hand" : null;
				if (!hand.includes(source.card)) return null;
				if (step === "play") return "area";
				if (step === "discard") return "discards";
				return null;
			},
			drop: (source, zone) => {
				if (zone === null || get().dropTarget(source) !== zone) return false;
				if (source.kind === "deck")
					return yours({ seat: you, kind: "drawDeck" });
				if (source.kind === "agora")
					return yours({ seat: you, kind: "drawAgora", slot: source.slot });
				return yours({
					seat: you,
					kind: zone === "area" ? "play" : "discard",
					card: source.card,
				});
			},

			pressKey: (key) => {
				const state = get();
				if (key === "?") {
					set({ help: !state.help, enlarged: null });
					return true;
				}
				if (key === "Escape") {
					if (state.enlarged !== null) set({ enlarged: null });
					else if (state.help) set({ help: false });
					else if (state.history) set({ history: false });
					else if (state.selected !== null) set({ selected: null });
					else return false;
					return true;
				}
				if (state.help) return false;
				const lower = key.toLowerCase();
				if (lower === "h") {
					// The drawer leaves the table playable: no other key waits on
					// it. It stays shut while you pick a Card to discard.
					if (discarding(state.view)) return false;
					set({ history: !state.history });
					return true;
				}
				if (lower === "t") {
					say({ kind: "table", view: state.view });
					return true;
				}
				const visible = faceUpCards(state.view);
				if (lower === "e") {
					// The lifted Card, or else the first one on the table.
					const card = state.selected ?? visible[0] ?? null;
					if (state.enlarged === null && card === null) return false;
					set({ enlarged: state.enlarged === null ? card : null });
					return true;
				}
				if (
					state.enlarged !== null &&
					(key === "ArrowLeft" || key === "ArrowRight")
				) {
					const at = visible.indexOf(state.enlarged);
					const by = key === "ArrowRight" ? 1 : -1;
					const next = (at + by + visible.length) % visible.length;
					set({ enlarged: visible[next] ?? null });
					return true;
				}
				if (!yourMove(state)) return false;
				const { step, hand } = state.view;
				const index = handIndex(key);
				if (step === "draw") {
					if (lower === "d") return yours({ seat: you, kind: "drawDeck" });
					if (index === null) return false;
					return yours({ seat: you, kind: "drawAgora", slot: index });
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
				// Said once, after the live region is on the page to read it.
				if (saidCount === 0) say({ kind: "start", view: get().view });
				if (computerToAct()) computerTurn();
			},
			dispose: stop,
		};
	});
};

export {
	combinationShowTime,
	createComputerGame,
	discarding,
	fastTiming,
	humanTiming,
	yourMove,
};
export type {
	ComputerGame,
	Formed,
	ComputerGameOptions,
	ComputerGameState,
	ComputerTurn,
	DragSource,
	Timing,
};
