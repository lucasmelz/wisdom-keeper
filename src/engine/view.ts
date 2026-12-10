import { otherSeat } from "./game";
import { sumPoints } from "./scoring";
import type { GameState, PlayerView, Seat } from "./types";

/**
 * The projection one side may know: its own Hand, both Areas, the Agora, the
 * Deck and opponent Hand sizes, the discards, the scores and whose step it
 * is. It never holds the other Hand's contents or the Deck order.
 */
const playerView = (state: GameState, seat: Seat): PlayerView => {
	const [first, second] = state.sides;
	// A copy, so changing the view never changes the game.
	return structuredClone({
		seat,
		rules: state.rules,
		hand: state.sides[seat].hand,
		opponentHandSize: state.sides[otherSeat(seat)].hand.length,
		areas: [first.area, second.area],
		combinations: [first.combinations, second.combinations],
		scores: [sumPoints(first.combinations), sumPoints(second.combinations)],
		agora: state.agora,
		deckSize: state.deck.length,
		discards: state.discards,
		firstSeat: state.firstSeat,
		toAct: state.toAct,
		step: state.step,
		turn: state.turn,
		compensationDraw: state.compensationDraw,
		result: state.result,
	});
};

export { playerView };
