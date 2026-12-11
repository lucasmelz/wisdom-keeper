import { type CardId, cards } from "../cards";
import type { Difficulty, ScoredCombination } from "../engine";
import type { GameRecord } from "./play";

// What a batch of games measures, and the six balance gates the measures are
// checked against (issue #21).

/** The two difficulties of a matchup; each goes first in half its games. */
type Pairing = [Difficulty, Difficulty];

/** Where points come from: each Combination type, and the rest. */
type PointSource =
	| "school"
	| "founder"
	| "idea"
	| "completeSchool"
	| "compensation";

const pointSourceNames: Record<PointSource, string> = {
	school: "Philosopher + School",
	founder: "Founder + School",
	idea: "Philosopher + Idea",
	completeSchool: "Complete School bonus",
	compensation: "Second-player compensation",
};

/** The Combination types, as gate 6 counts them. */
const combinationTypes: PointSource[] = ["school", "founder", "idea"];

const sourceOf = ({ combination, founder }: ScoredCombination): PointSource =>
	combination.kind === "idea" ? "idea" : founder ? "founder" : "school";

type MatchupStats = {
	pairing: Pairing;
	games: number;
	/** Games the first player won, a draw counting half. */
	firstPlayerWinRate: number;
	/**
	 * Share of games each difficulty of the pairing won; a draw is no win. In
	 * a mirror both are Seat 0's.
	 */
	winRates: [number, number];
	/** Share of games settled on score, by the tiebreak, or drawn. */
	decidedBy: Record<GameRecord["decidedBy"], number>;
	margins: {
		median: number;
		p90: number;
		/** Share of games decided by 3 points or fewer. */
		closeShare: number;
		/** Median of each game's margin over the winner's score. */
		medianRelative: number;
	};
	/**
	 * Every Card played in at least one game: in how many, and how often it
	 * was in the winner's Area (never in a draw) or scored nothing.
	 * Highest winner's share first.
	 */
	cards: {
		card: CardId;
		played: number;
		winnerShare: number;
		/** Share of the games it was played in where it was in no Combination. */
		neverScored: number;
	}[];
	pacing: {
		/** Turns either side played nothing on. */
		playedNothingPerGame: number;
		/** Share of draws taken from the Agora rather than the Deck. */
		agoraDrawShare: number;
	};
	handLimit: {
		/** Share of games with at least one discard. */
		gamesWithDiscard: number;
		discardsPerGame: number;
	};
	/** Combinations of each type formed per game, both sides together. */
	combinationsPerGame: Record<"school" | "founder" | "idea", number>;
	/** Each School and the share of games it was completed in, by either side. */
	schools: { school: CardId; completedShare: number }[];
	/** Each source's share of every point scored. */
	points: Record<PointSource, number>;
};

type GateResult = {
	gate: number;
	name: string;
	target: string;
	/** The measured numbers, ready to print. */
	measured: string;
	status: "pass" | "fail" | "skipped";
};

/** A share as a percentage with one decimal, such as "55.0%". */
const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

/** A side's share of a game's win: 1 for a win, ½ for a draw. */
const winShare = (game: GameRecord, seat: number) =>
	game.winner === null ? 0.5 : game.winner === seat ? 1 : 0;

/** 1 when the side won the game, 0 for a loss or a draw. */
const won = (game: GameRecord, seat: number) => (game.winner === seat ? 1 : 0);

const mean = (values: number[]) =>
	values.length === 0
		? 0
		: values.reduce((sum, value) => sum + value, 0) / values.length;

/** The middle value; the mean of the two middle ones for an even count. */
const median = (values: number[]) => {
	const sorted = [...values].sort((a, b) => a - b);
	const middle = sorted.length / 2;
	if (sorted.length === 0) return 0;
	return sorted.length % 2 === 1
		? (sorted[Math.floor(middle)] as number)
		: ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2;
};

/** The value at the percentile, by nearest rank. */
const percentile = (values: number[], share: number) => {
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.max(0, Math.ceil(share * sorted.length) - 1)] ?? 0;
};

const sum = (values: number[]) =>
	values.reduce((total, value) => total + value, 0);

/** A game's margin, and the winner's score (either score in a draw). */
const marginOf = ({ sides: [a, b] }: GameRecord) => ({
	margin: Math.abs(a.total - b.total),
	winnerScore: Math.max(a.total, b.total),
});

const schoolIds = cards
	.filter((card) => card.kind === "school")
	.map((card) => card.id);

const cardStats = (games: GameRecord[]): MatchupStats["cards"] => {
	const tally = new Map<
		CardId,
		{ played: number; won: number; neverScored: number }
	>();
	for (const game of games)
		game.sides.forEach((side, seat) => {
			const scored = new Set(
				side.combinations.flatMap(({ combination }) => [
					combination.philosopher,
					combination.kind === "school" ? combination.school : combination.idea,
				]),
			);
			for (const card of side.area) {
				const entry = tally.get(card) ?? { played: 0, won: 0, neverScored: 0 };
				entry.played += 1;
				entry.won += won(game, seat);
				if (!scored.has(card)) entry.neverScored += 1;
				tally.set(card, entry);
			}
		});
	return [...tally]
		.map(([card, { played, won, neverScored }]) => ({
			card,
			played,
			winnerShare: won / played,
			neverScored: neverScored / played,
		}))
		.sort((a, b) => b.winnerShare - a.winnerShare || b.played - a.played);
};

const pointShares = (games: GameRecord[]): MatchupStats["points"] => {
	const points: Record<PointSource, number> = {
		school: 0,
		founder: 0,
		idea: 0,
		completeSchool: 0,
		compensation: 0,
	};
	let all = 0;
	for (const game of games)
		for (const side of game.sides) {
			all += side.total;
			for (const scored of side.combinations)
				points[sourceOf(scored)] += scored.points;
			for (const { points: bonus } of side.completeSchools)
				points.completeSchool += bonus;
			points.compensation += side.compensation;
		}
	for (const source of Object.keys(points) as PointSource[])
		points[source] = all === 0 ? 0 : points[source] / all;
	return points;
};

const measure = (pairing: Pairing, games: GameRecord[]): MatchupStats => {
	const margins = games.map(marginOf);
	const sides = games.flatMap((game) => game.sides);
	/** The mean per game of a number summed over both sides. */
	const perGame = (count: (side: GameRecord["sides"][number]) => number) =>
		games.length === 0 ? 0 : sum(sides.map(count)) / games.length;
	const draws = sum(
		sides.map((side) => side.drewFromDeck + side.drewFromAgora),
	);
	const decided = (how: GameRecord["decidedBy"]) =>
		mean(games.map((game) => (game.decidedBy === how ? 1 : 0)));
	const combinationsOf = (type: PointSource) =>
		perGame(
			(side) =>
				side.combinations.filter((scored) => sourceOf(scored) === type).length,
		);
	return {
		pairing,
		games: games.length,
		firstPlayerWinRate: mean(
			games.map((game) => winShare(game, game.firstSeat)),
		),
		winRates: [0, 1].map((index) =>
			mean(
				games.map((game) =>
					won(
						game,
						game.sides.findIndex((side) => side.difficulty === pairing[index]),
					),
				),
			),
		) as [number, number],
		decidedBy: {
			score: decided("score"),
			combinations: decided("combinations"),
			draw: decided("draw"),
		},
		margins: {
			median: median(margins.map(({ margin }) => margin)),
			p90: percentile(
				margins.map(({ margin }) => margin),
				0.9,
			),
			closeShare: mean(margins.map(({ margin }) => (margin <= 3 ? 1 : 0))),
			medianRelative: median(
				margins.map(({ margin, winnerScore }) =>
					winnerScore === 0 ? 0 : margin / winnerScore,
				),
			),
		},
		cards: cardStats(games),
		schools: schoolIds.map((school) => ({
			school,
			completedShare: mean(
				games.map((game) =>
					game.sides.some((side) =>
						side.completeSchools.some((each) => each.school === school),
					)
						? 1
						: 0,
				),
			),
		})),
		points: pointShares(games),
		pacing: {
			playedNothingPerGame: perGame((side) => side.playedNothing),
			agoraDrawShare:
				draws === 0 ? 0 : sum(sides.map((side) => side.drewFromAgora)) / draws,
		},
		handLimit: {
			gamesWithDiscard: mean(
				games.map((game) =>
					game.sides.some((side) => side.discards > 0) ? 1 : 0,
				),
			),
			discardsPerGame: perGame((side) => side.discards),
		},
		combinationsPerGame: {
			school: combinationsOf("school"),
			founder: combinationsOf("founder"),
			idea: combinationsOf("idea"),
		},
	};
};

const samePairing = (a: Pairing, b: Pairing) =>
	(a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);

/** The matchup of these two difficulties, in either order, if it was played. */
const findMatchup = (matchups: MatchupStats[], pairing: Pairing) =>
	matchups.find((stats) => samePairing(stats.pairing, pairing));

const checkGates = (matchups: MatchupStats[]): GateResult[] => {
	const find = (pairing: Pairing) => findMatchup(matchups, pairing);
	const hard = find(["hard", "hard"]);
	const skipped = (gate: number, name: string, target: string, needs: string) =>
		({
			gate,
			name,
			target,
			measured: `needs ${needs}`,
			status: "skipped",
		}) as const;

	const gate1 = (): GateResult => {
		const name = "The first player wins 45–55% of games";
		const target = "45–55%";
		if (!hard) return skipped(1, name, target, "Hard v Hard");
		const rate = hard.firstPlayerWinRate;
		return {
			gate: 1,
			name,
			target,
			measured: percent(rate),
			status: rate >= 0.45 && rate <= 0.55 ? "pass" : "fail",
		};
	};

	const gate2 = (): GateResult => {
		const name =
			"At least 25% of games within 3 points, median margin at most 20% of the winner's score";
		const target = "≥ 25%, ≤ 20%";
		if (!hard) return skipped(2, name, target, "Hard v Hard");
		const { closeShare, medianRelative } = hard.margins;
		return {
			gate: 2,
			name,
			target,
			measured: `${percent(closeShare)} within 3 points, median margin ${percent(medianRelative)} of the winner's score`,
			status: closeShare >= 0.25 && medianRelative <= 0.2 ? "pass" : "fail",
		};
	};

	/** How often `stronger` beat `weaker`, if that matchup was played. */
	const beats = (weaker: Difficulty, stronger: Difficulty) => {
		const stats = find([weaker, stronger]);
		if (!stats) return undefined;
		return stats.winRates[stats.pairing[0] === stronger ? 0 : 1];
	};

	const gate3 = (): GateResult => {
		const name =
			"Normal beats Easy at least 75%, Hard beats Normal at least 60%";
		const target = "≥ 75%, ≥ 60%";
		const normal = beats("easy", "normal");
		const hardWins = beats("normal", "hard");
		if (normal === undefined || hardWins === undefined)
			return skipped(3, name, target, "Easy v Normal and Normal v Hard");
		return {
			gate: 3,
			name,
			target,
			measured: `Normal beats Easy ${percent(normal)}, Hard beats Normal ${percent(hardWins)}`,
			status: normal >= 0.75 && hardWins >= 0.6 ? "pass" : "fail",
		};
	};

	const gate4 = (): GateResult => {
		const name =
			"No Card is in the winner's Area in over 70% of the games it was played";
		const target = "≤ 70%";
		if (!hard) return skipped(4, name, target, "Hard v Hard");
		const top = hard.cards[0];
		if (!top)
			return {
				gate: 4,
				name,
				target,
				measured: "no Card played",
				status: "pass",
			};
		return {
			gate: 4,
			name,
			target,
			measured: `highest: ${top.card}, ${percent(top.winnerShare)} of ${top.played} games`,
			status: top.winnerShare <= 0.7 ? "pass" : "fail",
		};
	};

	const gate5 = (): GateResult => {
		const name = "Every School is completed in at least 3% of games";
		const target = "≥ 3%";
		if (!hard) return skipped(5, name, target, "Hard v Hard");
		const lowest = hard.schools.reduce((low, school) =>
			school.completedShare < low.completedShare ? school : low,
		);
		return {
			gate: 5,
			name,
			target,
			measured: `lowest: ${lowest.school}, ${percent(lowest.completedShare)}`,
			status: lowest.completedShare >= 0.03 ? "pass" : "fail",
		};
	};

	const gate6 = (): GateResult => {
		const name = "No Combination type makes up over 60% of points";
		const target = "≤ 60%";
		if (!hard) return skipped(6, name, target, "Hard v Hard");
		const largest = combinationTypes.reduce((top, type) =>
			hard.points[type] > hard.points[top] ? type : top,
		);
		const share = hard.points[largest];
		return {
			gate: 6,
			name,
			target,
			measured: `highest: ${pointSourceNames[largest]}, ${percent(share)}`,
			status: share <= 0.6 ? "pass" : "fail",
		};
	};

	return [gate1(), gate2(), gate3(), gate4(), gate5(), gate6()];
};

export { checkGates, findMatchup, measure, percent, pointSourceNames };
export type { GateResult, MatchupStats, Pairing, PointSource };
