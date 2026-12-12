import {
	type Difficulty,
	type GameState,
	type Move,
	type RngState,
	type RulesConfig,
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
import type { Sound } from "../shared/sound";
import { type TableGame, createTableGame } from "./tableGame";

// One game against the Computer: the engine state, kept in this browser, and
// the Computer's turns, shown on a table store. A new one is made each time
// the player enters `#/versus`, so a reload starts a new game.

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

type ComputerGame = TableGame;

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

const createComputerGame = ({
	seed,
	difficulty,
	rules = defaultRules,
	timing = humanTiming,
	setup,
	playSound,
}: ComputerGameOptions) => {
	const you: Seat = 0;
	const opponent = otherSeat(you);
	let game: GameState = createGame(seed, rules, setup);
	let rng = computerRng(seed, opponent);
	// The think time comes from the seed too, so a game replays the same.
	let thinkRng: RngState = seed;

	const computerToAct = () => game.toAct === opponent && game.step !== "over";

	return createTableGame({
		you,
		view: playerView(game, you),
		playSound,
		drive: (table) => {
			/** Applies a move and shows what you may know of the result. */
			const apply = (move: Move) => {
				const { state, events } = applyMove(game, move);
				game = state;
				table.show(playerView(game, you), events);
			};

			/** The Computer thinks, then draws, plays and discards, one by one. */
			const computerTurn = () => {
				table.setOpponent({ busy: true, takes: null });
				const [min, max] = timing.think;
				const [random, next] = nextRandom(thinkRng);
				thinkRng = next;
				table.later(min + random * (max - min), computerMove);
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
					table.setOpponent({ busy: true, takes: move.slot });
					table.later(timing.take, () => {
						table.setOpponent({ busy: true, takes: null });
						afterComputerMove(move);
					});
				} else {
					afterComputerMove(move);
				}
			};

			const afterComputerMove = (move: Move) => {
				apply(move);
				if (computerToAct()) {
					table.later(timing.move, computerMove);
				} else {
					table.setOpponent({ busy: false, takes: null });
				}
			};

			return {
				move: (move) => {
					const legal = legalMoves(game).some(
						(option) => JSON.stringify(option) === JSON.stringify(move),
					);
					if (!legal) return false;
					apply(move);
					if (computerToAct()) computerTurn();
					return true;
				},
				start: () => {
					if (computerToAct()) computerTurn();
				},
			};
		},
	});
};

export { createComputerGame, fastTiming, humanTiming };
export type { ComputerGame, ComputerGameOptions, Timing };
