import { describe, expect, it } from "vitest";
import { type Combination, cards } from "../cards";
import type { Difficulty, ScoredCombination, Seat } from "../engine";
import { type Pairing, checkGates, measure } from "./gates";
import type { GameRecord, SideRecord } from "./play";

// Hand-built game records, so each gate's numbers are known in advance.

type SideSpec = Partial<Omit<SideRecord, "combinations">> & {
	combinations?: Combination[];
};

/** A Combination as scored: 2 with a School, 3 with a founder, 3 with an Idea. */
const scored = (combination: Combination): ScoredCombination => {
	const founder =
		combination.kind === "school" && combination.philosopher === "plato";
	return {
		combination,
		points: combination.kind === "idea" ? 3 : founder ? 3 : 2,
		founder,
		turn: 1,
	};
};

const side = (difficulty: Difficulty, spec: SideSpec = {}): SideRecord => ({
	difficulty,
	total: 0,
	area: [],
	completeSchools: [],
	compensation: 0,
	turns: 20,
	playedNothing: 0,
	drewFromDeck: 20,
	drewFromAgora: 0,
	discards: 0,
	...spec,
	combinations: (spec.combinations ?? []).map(scored),
});

/** A game won by `winner` (or drawn), 10 to 8 unless the totals are given. */
const game = ({
	winner,
	firstSeat = 0,
	difficulties = ["hard", "hard"],
	sides = [{}, {}],
}: {
	winner: Seat | null;
	firstSeat?: Seat;
	difficulties?: [Difficulty, Difficulty];
	sides?: [SideSpec, SideSpec];
}): GameRecord => {
	const totals = winner === null ? [9, 9] : winner === 0 ? [10, 8] : [8, 10];
	return {
		seed: 1,
		firstSeat,
		winner,
		decidedBy: winner === null ? "draw" : "score",
		sides: [
			side(difficulties[0], { total: totals[0], ...sides[0] }),
			side(difficulties[1], { total: totals[1], ...sides[1] }),
		],
	};
};

/** `count` copies of a game. */
const times = (count: number, record: GameRecord): GameRecord[] =>
	Array.from({ length: count }, () => record);

const hardMirror: Pairing = ["hard", "hard"];

/** The result of one gate. */
const gate = (number: number, ...matchups: Parameters<typeof measure>[]) => {
	const result = checkGates(matchups.map((args) => measure(...args))).find(
		(each) => each.gate === number,
	);
	if (!result) throw new Error(`No gate ${number}`);
	return result;
};

describe("gate 1: the first player wins 45–55% of Hard v Hard games", () => {
	it("passes at 55%, counting a draw as half a win", () => {
		const games = [
			...times(50, game({ winner: 0, firstSeat: 0 })),
			...times(10, game({ winner: null })),
			...times(40, game({ winner: 0, firstSeat: 1 })),
		];
		expect(gate(1, [hardMirror, games])).toMatchObject({
			status: "pass",
			measured: "55.0%",
		});
	});

	it("fails above 55%", () => {
		const games = [
			...times(56, game({ winner: 1, firstSeat: 1 })),
			...times(44, game({ winner: 1, firstSeat: 0 })),
		];
		expect(gate(1, [hardMirror, games])).toMatchObject({
			status: "fail",
			measured: "56.0%",
		});
	});

	it("is skipped without a Hard v Hard matchup", () => {
		const games = times(10, game({ winner: 0 }));
		expect(gate(1, [["normal", "normal"], games]).status).toBe("skipped");
	});
});

describe("gate 2: Hard v Hard games are close", () => {
	/** A game won 10 to 8: 2 points, 20% of the winner's score. */
	const close = game({ winner: 0 });
	/** A game won 20 to 16: 4 points, also 20% of the winner's score. */
	const wide = game({ winner: 1, sides: [{ total: 16 }, { total: 20 }] });

	it("passes with 25% of games within 3 points and a median margin of 20%", () => {
		const games = [...times(25, close), ...times(75, wide)];
		expect(gate(2, [hardMirror, games])).toMatchObject({
			status: "pass",
			measured:
				"25.0% within 3 points, median margin 20.0% of the winner's score",
		});
	});

	it("fails with fewer than 25% of games within 3 points", () => {
		const games = [...times(24, close), ...times(76, wide)];
		expect(gate(2, [hardMirror, games]).status).toBe("fail");
	});

	it("fails when the median margin is over 20% of the winner's score", () => {
		const games = times(
			100,
			game({ winner: 0, sides: [{ total: 10 }, { total: 7 }] }),
		);
		expect(gate(2, [hardMirror, games])).toMatchObject({
			status: "fail",
			measured:
				"100.0% within 3 points, median margin 30.0% of the winner's score",
		});
	});
});

describe("gate 3: each difficulty beats the one below it", () => {
	/** `wins` games won by `stronger`, the rest by `weaker`, seats swapped each game. */
	const matchup = (
		weaker: Difficulty,
		stronger: Difficulty,
		wins: number,
	): GameRecord[] =>
		Array.from({ length: 100 }, (_, i) => {
			const seats: [Difficulty, Difficulty] =
				i % 2 === 0 ? [weaker, stronger] : [stronger, weaker];
			const strongerSeat: Seat = i % 2 === 0 ? 1 : 0;
			const winner: Seat = i < wins ? strongerSeat : strongerSeat === 0 ? 1 : 0;
			return game({ winner, difficulties: seats });
		});

	it("passes when Normal beats Easy 75% and Hard beats Normal 60%", () => {
		expect(
			gate(
				3,
				[["easy", "normal"], matchup("easy", "normal", 75)],
				[["normal", "hard"], matchup("normal", "hard", 60)],
			),
		).toMatchObject({
			status: "pass",
			measured: "Normal beats Easy 75.0%, Hard beats Normal 60.0%",
		});
	});

	it("fails when Hard beats Normal less than 60%, whatever order the pairing is in", () => {
		expect(
			gate(
				3,
				[["normal", "easy"], matchup("easy", "normal", 80)],
				[["hard", "normal"], matchup("normal", "hard", 59)],
			),
		).toMatchObject({
			status: "fail",
			measured: "Normal beats Easy 80.0%, Hard beats Normal 59.0%",
		});
	});

	it("counts a draw as no win for either", () => {
		const games = [
			...matchup("easy", "normal", 75).slice(0, 75),
			...times(25, game({ winner: null, difficulties: ["easy", "normal"] })),
		];
		expect(
			gate(
				3,
				[["easy", "normal"], games],
				[["normal", "hard"], matchup("normal", "hard", 60)],
			).measured,
		).toBe("Normal beats Easy 75.0%, Hard beats Normal 60.0%");
		const fewer = [
			...games.slice(0, 74),
			game({ winner: null, difficulties: ["easy", "normal"] }),
			...games.slice(75),
		];
		expect(
			gate(
				3,
				[["easy", "normal"], fewer],
				[["normal", "hard"], matchup("normal", "hard", 60)],
			).status,
		).toBe("fail");
	});

	it("is skipped without both cross-level matchups", () => {
		expect(
			gate(3, [["easy", "normal"], matchup("easy", "normal", 75)]).status,
		).toBe("skipped");
	});
});

describe("gate 4: no Card is in the winner's Area in over 70% of the games it was played", () => {
	/** Plato in the winner's Area in `wins` of 100 games, the loser's in the rest. */
	const games = (wins: number) =>
		Array.from({ length: 100 }, (_, i) =>
			game({
				winner: 0,
				sides: i < wins ? [{ area: ["plato"] }, {}] : [{}, { area: ["plato"] }],
			}),
		);

	it("passes at 70%", () => {
		expect(gate(4, [hardMirror, games(70)])).toMatchObject({
			status: "pass",
			measured: "highest: plato, 70.0% of 100 games",
		});
	});

	it("fails over 70%", () => {
		expect(gate(4, [hardMirror, games(71)]).status).toBe("fail");
	});

	it("counts a drawn game as one without a winner", () => {
		// In the winner's Area in 70 games and in a drawn game's Area in 30.
		const drawn = game({ winner: null, sides: [{ area: ["plato"] }, {}] });
		const records = [...games(70).slice(0, 70), ...times(30, drawn)];
		expect(gate(4, [hardMirror, records]).measured).toBe(
			"highest: plato, 70.0% of 100 games",
		);
	});
});

describe("gate 5: every School is completed in at least 3% of games", () => {
	const schools = cards.filter((card) => card.kind === "school");
	/** Every School completed in `count` of 100 games, by either side. */
	const games = (completions: (school: string) => number) =>
		Array.from({ length: 100 }, (_, i) => {
			const complete = schools
				.filter((school) => i < completions(school.id))
				.map((school) => ({ school: school.id, points: 5 }));
			return game({
				winner: 0,
				sides:
					i % 2 === 0
						? [{ completeSchools: complete }, {}]
						: [{}, { completeSchools: complete }],
			});
		});

	it("passes when the rarest School is completed in 3% of games", () => {
		expect(gate(5, [hardMirror, games(() => 3)])).toMatchObject({
			status: "pass",
			measured: "lowest: ionian-school, 3.0%",
		});
	});

	it("fails when one School is completed in fewer", () => {
		expect(
			gate(5, [hardMirror, games((id) => (id === "socratic-school" ? 2 : 10))]),
		).toMatchObject({
			status: "fail",
			measured: "lowest: socratic-school, 2.0%",
		});
	});
});

describe("gate 6: no Combination type makes up over 60% of points", () => {
	const idea: Combination = {
		kind: "idea",
		philosopher: "plato",
		idea: "theory-of-forms",
	};
	const school: Combination = {
		kind: "school",
		philosopher: "speusippus",
		school: "platonic-school",
	};
	const founder: Combination = {
		kind: "school",
		philosopher: "plato",
		school: "platonic-school",
	};

	it("passes when the largest type is under 60% of every point scored", () => {
		// 16 points: Ideas 6, School 2, founder 3, Complete School bonus 5.
		const record = game({
			winner: null,
			sides: [
				{ total: 8, combinations: [idea, idea, school] },
				{
					total: 8,
					combinations: [founder],
					completeSchools: [{ school: "socratic-school", points: 5 }],
				},
			],
		});
		expect(gate(6, [hardMirror, [record]])).toMatchObject({
			status: "pass",
			measured: "highest: Philosopher + Idea, 37.5%",
		});
	});

	it("fails when one type makes up over 60%", () => {
		const record = game({
			winner: 0,
			sides: [
				{ total: 12, combinations: [idea, idea, idea, idea] },
				{ total: 2, combinations: [school] },
			],
		});
		expect(gate(6, [hardMirror, [record]])).toMatchObject({
			status: "fail",
			measured: "highest: Philosopher + Idea, 85.7%",
		});
	});
});

describe("measure, for the report", () => {
	const idea: Combination = {
		kind: "idea",
		philosopher: "plato",
		idea: "theory-of-forms",
	};
	const games: GameRecord[] = [
		// Won 10 to 8 on score; Plato scored, Zeno didn't.
		game({
			winner: 0,
			sides: [
				{
					area: ["plato", "theory-of-forms", "zeno"],
					combinations: [idea],
					playedNothing: 2,
					drewFromAgora: 5,
					drewFromDeck: 15,
					discards: 2,
				},
				{ playedNothing: 4 },
			],
		}),
		// Tied 9 to 9, settled on Combinations made.
		{
			...game({ winner: 1, sides: [{ total: 9 }, { total: 9 }] }),
			decidedBy: "combinations",
		},
		game({ winner: null, sides: [{ discards: 1 }, {}] }),
		game({ winner: 1, sides: [{ total: 4 }, { total: 20 }] }),
	];
	const stats = measure(hardMirror, games);

	it("counts how games were decided", () => {
		expect(stats.decidedBy).toEqual({
			score: 0.5,
			combinations: 0.25,
			draw: 0.25,
		});
	});

	it("gives the median and 90th percentile margin", () => {
		// Margins 2, 0, 0, 16.
		expect(stats.margins.median).toBe(1);
		expect(stats.margins.p90).toBe(16);
	});

	it("measures pacing and the Hand limit", () => {
		expect(stats.pacing.playedNothingPerGame).toBe(1.5);
		// 5 Agora draws of the 160 draws made.
		expect(stats.pacing.agoraDrawShare).toBeCloseTo(5 / 160);
		expect(stats.handLimit.gamesWithDiscard).toBe(0.5);
		expect(stats.handLimit.discardsPerGame).toBe(0.75);
	});

	it("counts Combinations of each type per game, and Cards that never scored", () => {
		expect(stats.combinationsPerGame).toEqual({
			school: 0,
			founder: 0,
			idea: 0.25,
		});
		expect(stats.cards.find(({ card }) => card === "zeno")).toMatchObject({
			played: 1,
			neverScored: 1,
		});
		expect(stats.cards.find(({ card }) => card === "plato")?.neverScored).toBe(
			0,
		);
	});
});
