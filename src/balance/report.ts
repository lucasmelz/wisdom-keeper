import type { Difficulty } from "../engine";
import {
	type GateResult,
	type MatchupStats,
	type PointSource,
	findMatchup,
	percent,
	pointSourceNames,
} from "./gates";
import type { BalanceRun } from "./run";

// The balance report as Markdown: printed by `npm run balance` and saved
// under docs/balance/ with the seeds and rules config it ran with.

const names: Record<Difficulty, string> = {
	easy: "Easy",
	normal: "Normal",
	hard: "Hard",
};

const decimal = (value: number) => value.toFixed(2);
const count = (value: number) => value.toLocaleString("en-US");

const matchupName = ({ pairing: [a, b] }: MatchupStats) =>
	`${names[a]} v ${names[b]}`;

const row = (cells: string[]) => `| ${cells.join(" | ")} |`;

const table = (header: string[], rows: string[][]) =>
	[row(header), row(header.map(() => "---")), ...rows.map(row)].join("\n");

const statusLabels: Record<GateResult["status"], string> = {
	pass: "PASS",
	fail: "**FAIL**",
	skipped: "skipped",
};

const gatesSection = (gates: GateResult[]) => [
	"## Gates",
	"",
	"Gates 1, 2, 4, 5 and 6 are measured on Hard v Hard; gate 3 on Easy v Normal and Normal v Hard. A drawn game counts as half a win for the first player (gate 1) and as no win in gates 3 and 4. Gate 2's median margin is the median over games of each margin divided by that game's winning score.",
	"",
	table(
		["Gate", "Target", "Measured", "Result"],
		gates.map((gate) => [
			`${gate.gate}. ${gate.name}`,
			gate.target,
			gate.measured,
			statusLabels[gate.status],
		]),
	),
];

const sources: PointSource[] = [
	"school",
	"founder",
	"idea",
	"completeSchool",
	"compensation",
];

const matchupsSection = (matchups: MatchupStats[]) => {
	const each = (cell: (stats: MatchupStats) => string) => matchups.map(cell);
	const rows: [string, (stats: MatchupStats) => string][] = [
		["First player wins", (s) => percent(s.firstPlayerWinRate)],
		[
			"Wins of each difficulty",
			(s) =>
				s.pairing[0] === s.pairing[1]
					? "mirror"
					: `${names[s.pairing[0]]} ${percent(s.winRates[0])}, ${names[s.pairing[1]]} ${percent(s.winRates[1])}`,
		],
		["Settled by the tiebreak", (s) => percent(s.decidedBy.combinations)],
		["Drawn games", (s) => percent(s.decidedBy.draw)],
		["Median margin", (s) => decimal(s.margins.median)],
		["90th percentile margin", (s) => decimal(s.margins.p90)],
		["Games within 3 points", (s) => percent(s.margins.closeShare)],
		[
			"Median margin, share of the winner's score",
			(s) => percent(s.margins.medianRelative),
		],
		[
			"Turns playing nothing, per game",
			(s) => decimal(s.pacing.playedNothingPerGame),
		],
		["Cards drawn from the Agora", (s) => percent(s.pacing.agoraDrawShare)],
		["Games with a discard", (s) => percent(s.handLimit.gamesWithDiscard)],
		["Discards per game", (s) => decimal(s.handLimit.discardsPerGame)],
		...(["school", "founder", "idea"] as const).map(
			(type): [string, (stats: MatchupStats) => string] => [
				`${pointSourceNames[type]} Combinations per game`,
				(s) => decimal(s.combinationsPerGame[type]),
			],
		),
		...sources.map((source): [string, (stats: MatchupStats) => string] => [
			`Points from ${pointSourceNames[source]}`,
			(s) => percent(s.points[source]),
		]),
	];
	return [
		"## Matchups",
		"",
		table(
			["", ...each(matchupName)],
			[
				["Games", ...each((s) => count(s.games))],
				...rows.map(([label, cell]) => [label, ...each(cell)]),
			],
		),
	];
};

const cardsAndSchools = (hard: MatchupStats | undefined) =>
	hard
		? [
				"## Cards (Hard v Hard)",
				"",
				"Highest share in the winner's Area first; a draw counts half.",
				"",
				table(
					["Card", "Played in", "In the winner's Area", "Never scored"],
					hard.cards.map((card) => [
						card.card,
						count(card.played),
						percent(card.winnerShare),
						percent(card.neverScored),
					]),
				),
				"",
				"## Complete Schools (Hard v Hard)",
				"",
				table(
					["School", "Completed in"],
					hard.schools.map((school) => [
						school.school,
						percent(school.completedShare),
					]),
				),
				"",
			]
		: [];

/** The whole report for a run on `date` (YYYY-MM-DD). */
const renderReport = (run: BalanceRun, date: string): string => {
	const passed = run.gates.filter((gate) => gate.status === "pass").length;
	const failed = run.gates.filter((gate) => gate.status === "fail").length;
	const hard = findMatchup(run.matchups, ["hard", "hard"]);
	// Draws are report-only unless they pass 10% of a matchup's games (#21).
	const manyDraws = run.matchups.filter((stats) => stats.decidedBy.draw > 0.1);
	return [
		`# Balance report, ${date}`,
		"",
		`**${passed} of ${run.gates.length} gates pass${failed > 0 ? `, ${failed} fail` : ""}.** ${count(run.games)} games per pairing, seeds ${run.seeds.first}–${run.seeds.last}.`,
		"",
		...(manyDraws.length > 0
			? [
					`**Draws pass 10% of games in ${manyDraws.map(matchupName).join(", ")}.**`,
					"",
				]
			: []),
		...gatesSection(run.gates),
		"",
		...matchupsSection(run.matchups),
		"",
		...cardsAndSchools(hard),
		"## Replaying a game",
		"",
		`Game *i* of each pairing (counted from 0) is dealt from seed ${run.seeds.first} + *i*, with the pairing's first difficulty in Seat 0 on even games and in Seat 1 on odd ones. Seat 0 always goes first, and each Computer's generator is \`computerRng(seed, seat)\`. \`playGame(seed, [seat0, seat1], rules)\` in \`src/balance/play.ts\` replays it with the rules config below.`,
		"",
		"## Rules config",
		"",
		"```json",
		JSON.stringify(run.rules, null, "\t"),
		"```",
		"",
	].join("\n");
};

export { renderReport };
