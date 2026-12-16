import { type StoreApi, createStore } from "zustand/vanilla";
import type { CardId } from "../cards";
import {
	type GameEvent,
	type Move,
	type PlayerView,
	type ScoredCombination,
	type Seat,
	type SeenEvent,
	otherSeat,
} from "../engine";
import { type Sound, playSound as playSharedSound } from "../shared/sound";
import type { Said } from "./announce";
import type { DropZone } from "./layout";

// One Versus game as the table shows it, whoever the opponent is: what you
// may know of the game plus what only the table needs (the lifted Card, the
// enlarged Card, the shortcuts sheet, the history drawer, the Combinations
// just formed, the opponent's turn in progress, what the live region said).
// The game itself is kept elsewhere, by a driver: the Computer's game in
// this browser, or a Room's session. The table hands the driver your moves
// and the driver shows it each change.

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

/** The opponent's turn, as the table shows it. */
type OpponentTurn = {
	/** True while the opponent's move is under way and the table is locked. */
	busy: boolean;
	/** The Agora slot of the Card it is taking, while that Card glows. */
	takes: number | null;
};

/** What is being dragged: the Deck, an Agora Card or one of your Hand. */
type DragSource =
	| { kind: "deck" }
	| { kind: "agora"; slot: number }
	| { kind: "hand"; card: CardId };

type TableGameState = {
	/** Your seat. */
	you: Seat;
	/** What you may know of the game. */
	view: PlayerView;
	/** What happened in the last move, for the table to animate. */
	events: SeenEvent[];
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
	opponent: OpponentTurn;
	/**
	 * True while your move is sent and not yet confirmed (a Room's Guest
	 * waits on its Host). The table is locked meanwhile.
	 */
	pending: boolean;
	/** True while a Room's other side is out of reach: the table takes no move. */
	locked: boolean;
	/** What the live region has said for screen readers, oldest first. */
	said: Said[];
};

type TableGameActions = {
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
	 * Starts the table: says how to play, and starts the driver (the
	 * Computer begins its turn if it is to act). Safe to call again after
	 * `dispose`.
	 */
	start: () => void;
	/** Stops every timer and the driver, for a game no longer shown. */
	dispose: () => void;
};

type TableGame = TableGameState & TableGameActions;

/** Omit for each member of a union, keeping it a union. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
	? Omit<T, K>
	: never;

/** What a driver may do to the table it drives. */
type TableControl = {
	/** Shows a change: what you may know of the game now, and what changed it. */
	show: (view: PlayerView, events: SeenEvent[]) => void;
	/** Shows the opponent's turn: under way or not, and a Card it takes. */
	setOpponent: (turn: OpponentTurn) => void;
	/** Locks the table while your move waits to be confirmed, or unlocks it. */
	setPending: (pending: boolean) => void;
	/** Locks the table while the opponent is out of reach, or unlocks it. */
	setLocked: (locked: boolean) => void;
	/** Runs `run` after `ms` milliseconds, unless the table is disposed first. */
	later: (ms: number, run: () => void) => void;
	/** The table as it is now. */
	state: () => TableGame;
};

/** Keeps the game for a table: takes your moves and shows each change. */
type TableDriver = {
	/**
	 * Makes or sends one of your moves, and says whether it was taken. Only
	 * called on your move, while the table isn't locked.
	 */
	move: (move: Move) => boolean;
	/** The table started: the driver may begin the opponent's turn. */
	start?: () => void;
	/** The table is no longer shown. */
	dispose?: () => void;
};

type TableGameOptions = {
	/** Your seat. */
	you: Seat;
	/** What you may know of the game as the table opens. */
	view: PlayerView;
	/** Makes the driver, given what it may do to the table. */
	drive: (table: TableControl) => TableDriver;
	/** True when the table opens locked, as a resumed Room's does. */
	locked?: boolean;
	/** Plays a sound effect; the shared sound effects unless replaced. */
	playSound?: (sound: Sound) => void;
};

/**
 * The one sound for what a move did: the end of the game, else a
 * Combination, else a Card laid down, else a draw.
 */
const soundOf = (events: SeenEvent[], you: Seat): Sound | null => {
	const has = (kind: GameEvent["kind"]) =>
		events.some((event) => event.kind === kind);
	const over = events.find((event) => event.kind === "gameOver");
	if (over) return over.result.winner === you ? "victory" : "gameover";
	if (has("combination")) return "combination";
	if (has("play") || has("discard")) return "drop";
	if (has("draw")) return "draw";
	return null;
};

/** True on your Discard step, while you pick the Card that goes. */
const discarding = (view: PlayerView) =>
	view.toAct === view.seat && view.step === "discard";

/**
 * True when the table takes your input: your turn, no opponent move under
 * way, no move of yours waiting to be confirmed, and the opponent in reach.
 */
const yourMove = ({ view, you, opponent, pending, locked }: TableGameState) =>
	view.toAct === you &&
	view.step !== "over" &&
	!opponent.busy &&
	!pending &&
	!locked;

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

const createTableGame = ({
	you,
	view: firstView,
	drive,
	locked = false,
	playSound = playSharedSound,
}: TableGameOptions): StoreApi<TableGame> => {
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

	return createStore<TableGame>()((set, get) => {
		let saidCount = 0;
		/** Adds an entry to the live region, numbered so a repeat is read again. */
		const say = (entry: DistributiveOmit<Said, "id">) => {
			saidCount += 1;
			const said: Said = { ...entry, id: saidCount };
			set({ said: [...get().said, said].slice(-saidKept) });
		};

		let formedCount = 0;
		/** Shows the Combinations a move formed, then puts them away. */
		const showFormed = (events: SeenEvent[]) => {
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

		const driver = drive({
			show: (view, events) => {
				const sound = soundOf(events, you);
				if (sound) playSound(sound);
				set({
					view,
					events,
					selected: null,
					enlarged: null,
					// The Discard card takes the drawer's place, as it takes the tab's.
					...(discarding(view) ? { history: false } : {}),
				});
				if (events.length > 0) say({ kind: "move", events, view });
				showFormed(events);
			},
			setOpponent: (opponent) => set({ opponent }),
			setPending: (pending) => set({ pending }),
			setLocked: (locked) => set({ locked }),
			later,
			state: get,
		});

		/**
		 * Hands your move to the driver if the table takes input now, and
		 * says whether it was taken; ignores it otherwise.
		 */
		const yours = (move: Move): boolean => yourMove(get()) && driver.move(move);

		const handIndex = (key: string) => {
			const digit = Number(key);
			return Number.isInteger(digit) && digit >= 1 ? digit - 1 : null;
		};

		return {
			you,
			view: firstView,
			events: [],
			selected: null,
			enlarged: null,
			help: false,
			history: false,
			formed: null,
			opponent: { busy: false, takes: null },
			pending: false,
			locked,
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
			playNothing: () => {
				yours({ seat: you, kind: "playNothing" });
			},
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
					else if (state.selected !== null && !state.pending)
						set({ selected: null });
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
				driver.start?.();
			},
			dispose: () => {
				stop();
				driver.dispose?.();
			},
		};
	});
};

export { combinationShowTime, createTableGame, discarding, soundOf, yourMove };
export type {
	DragSource,
	Formed,
	OpponentTurn,
	TableControl,
	TableDriver,
	TableGame,
	TableGameOptions,
	TableGameState,
};
