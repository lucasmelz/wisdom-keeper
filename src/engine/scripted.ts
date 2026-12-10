import { applyMove } from "./game";
import type { GameEvent, GameState, Move, Setup } from "./types";

// Helpers for scripted games in tests. Not part of the engine's interface.

/**
 * A stacked setup: Cards dealt in this order, Hands in Seat order, then the
 * Agora, then the Deck, with Seat 0 going first.
 */
const stacked = ({
	hands,
	agora,
	deck = [],
}: {
	hands: [string[], string[]];
	agora: string[];
	deck?: string[];
}): Setup => ({
	deck: [...hands[0], ...hands[1], ...agora, ...deck],
	firstSeat: 0,
});

/** Applies the moves in order, returning the final state and every event. */
const run = (state: GameState, moves: Move[]) =>
	moves.reduce(
		(acc, move) => {
			const { state, events } = applyMove(acc.state, move);
			return { state, events: [...acc.events, ...events] };
		},
		{ state, events: [] as GameEvent[] },
	);

export { run, stacked };
