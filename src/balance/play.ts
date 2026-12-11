import type { CardId } from "../cards";
import {
	type CompleteSchool,
	type Difficulty,
	type GameResult,
	type GameState,
	type RulesConfig,
	type ScoredCombination,
	type Seat,
	applyMove,
	chooseComputerMove,
	computerRng,
	createGame,
	playerView,
} from "../engine";

// One seeded Computer-vs-Computer game, played to the end through the
// engine's public interface and boiled down to what the balance gates
// measure. Seat 0 always goes first, so whoever schedules the games decides
// who starts. Each Computer's generator comes from the seed the way the
// table's does, so the seed and the two difficulties replay the game exactly.

/** How one side did, and how it played. */
type SideRecord = {
	difficulty: Difficulty;
	total: number;
	area: CardId[];
	combinations: ScoredCombination[];
	completeSchools: CompleteSchool[];
	/** Points from the second-player compensation, if any. */
	compensation: number;
	turns: number;
	/** Turns it played nothing on. */
	playedNothing: number;
	drewFromDeck: number;
	drewFromAgora: number;
	/** Cards it discarded at the Hand limit. */
	discards: number;
};

type GameRecord = {
	seed: number;
	firstSeat: Seat;
	/** `null` for a draw. */
	winner: Seat | null;
	decidedBy: GameResult["decidedBy"];
	/** Indexed by Seat. */
	sides: [SideRecord, SideRecord];
};

/** Plays one game with these difficulties in Seat 0 (first) and Seat 1. */
const playGame = (
	seed: number,
	difficulties: [Difficulty, Difficulty],
	rules: RulesConfig,
): GameRecord => {
	let state: GameState = createGame(seed, rules, { firstSeat: 0 });
	const rngs = [computerRng(seed, 0), computerRng(seed, 1)];
	const counts = [0, 1].map(() => ({
		playedNothing: 0,
		drewFromDeck: 0,
		drewFromAgora: 0,
		discards: 0,
	}));
	while (state.result === null) {
		const seat = state.toAct;
		const { move, rng } = chooseComputerMove(
			playerView(state, seat),
			difficulties[seat],
			rngs[seat] as number,
		);
		rngs[seat] = rng;
		const count = counts[seat] as (typeof counts)[number];
		if (move.kind === "playNothing") count.playedNothing += 1;
		if (move.kind === "drawDeck") count.drewFromDeck += 1;
		if (move.kind === "drawAgora") count.drewFromAgora += 1;
		if (move.kind === "discard") count.discards += 1;
		state = applyMove(state, move).state;
	}
	const { result } = state;
	const side = (seat: Seat): SideRecord => ({
		difficulty: difficulties[seat],
		total: result.sides[seat].total,
		area: state.sides[seat].area,
		combinations: result.sides[seat].combinations,
		completeSchools: result.sides[seat].completeSchools,
		compensation: result.sides[seat].compensationPoints,
		turns: state.sides[seat].turns,
		...(counts[seat] as (typeof counts)[number]),
	});
	return {
		seed,
		firstSeat: state.firstSeat,
		winner: result.winner,
		decidedBy: result.decidedBy,
		sides: [side(0), side(1)],
	};
};

export { playGame };
export type { GameRecord, SideRecord };
