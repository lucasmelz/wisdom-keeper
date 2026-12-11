import { type Difficulty, type RulesConfig, defaultRules } from "../engine";
import {
	type GateResult,
	type MatchupStats,
	type Pairing,
	checkGates,
	measure,
} from "./gates";
import { playGame } from "./play";

// A balance run: seeded Computer-vs-Computer games for each pairing of
// difficulties, measured and checked against the six gates. Pure: the
// launcher in scripts/balance.ts prints and saves the report.

type BalanceOptions = {
	/** Games played for each pairing. */
	games: number;
	/** The first game's seed; each game after it takes the next one. */
	firstSeed: number;
	pairings: Pairing[];
	rules: RulesConfig;
};

type BalanceRun = {
	games: number;
	/** The seeds every pairing was played with: `first` to `last`. */
	seeds: { first: number; last: number };
	rules: RulesConfig;
	matchups: MatchupStats[];
	gates: GateResult[];
};

/** The matchups of issue #21: the two mirrors, then the three cross-levels. */
const defaultOptions: BalanceOptions = {
	games: 2000,
	firstSeed: 1,
	pairings: [
		["normal", "normal"],
		["hard", "hard"],
		["easy", "normal"],
		["normal", "hard"],
		["easy", "hard"],
	],
	rules: defaultRules,
};

/**
 * The games of one pairing: game `i` is dealt from seed `firstSeed + i`, with
 * the pairing's first difficulty in Seat 0 on even games and in Seat 1 on odd
 * ones. Seat 0 goes first, so each difficulty starts half the games. A seed
 * and its seats replay that game exactly.
 */
const schedule = (
	pairing: Pairing,
	games: number,
	firstSeed: number,
): { seed: number; seats: Pairing }[] =>
	Array.from({ length: games }, (_, i) => ({
		seed: firstSeed + i,
		seats: i % 2 === 0 ? [pairing[0], pairing[1]] : [pairing[1], pairing[0]],
	}));

const runBalance = (
	{ games, firstSeed, pairings, rules }: BalanceOptions,
	onMatchup?: (stats: MatchupStats) => void,
): BalanceRun => {
	const matchups = pairings.map((pairing) => {
		const records = schedule(pairing, games, firstSeed).map(({ seed, seats }) =>
			playGame(seed, seats, rules),
		);
		const stats = measure(pairing, records);
		onMatchup?.(stats);
		return stats;
	});
	return {
		games,
		seeds: { first: firstSeed, last: firstSeed + games - 1 },
		rules,
		matchups,
		gates: checkGates(matchups),
	};
};

const difficulties: Difficulty[] = ["easy", "normal", "hard"];

const usage = `Usage: npm run balance -- [options]

  --games <n>        Games per pairing (default ${defaultOptions.games})
  --seed <n>         The first game's seed (default ${defaultOptions.firstSeed})
  --pairings <list>  Comma-separated pairings, such as hard:hard,easy:normal
                     (default ${defaultOptions.pairings.map((pair) => pair.join(":")).join(",")})
  --out <folder>     Where the report is saved (default docs/balance)
  --no-write         Print the report without saving it`;

/** A whole number from `min` up, or an error naming the flag. */
const wholeNumber = (flag: string, value: string, min: number) => {
	const number = Number(value);
	if (!/^\d+$/.test(value) || number < min)
		throw new Error(`${flag} needs a whole number from ${min}, not "${value}"`);
	return number;
};

const parsePairing = (text: string): Pairing => {
	const parts = text.split(":");
	const [first, second] = parts;
	const isDifficulty = (part: string | undefined): part is Difficulty =>
		difficulties.includes(part as Difficulty);
	if (parts.length !== 2 || !isDifficulty(first) || !isDifficulty(second))
		throw new Error(
			`A pairing is two of ${difficulties.join(", ")} joined by ":", not "${text}"`,
		);
	return [first, second];
};

/**
 * The run's options from the command line. `out` is the folder the report
 * is saved in, or null to print it only. Throws on anything it doesn't know.
 */
const parseArgs = (argv: string[]): BalanceOptions & { out: string | null } => {
	const options = { ...defaultOptions, out: "docs/balance" as string | null };
	const args = argv.flatMap((arg) =>
		arg.startsWith("--") && arg.includes("=")
			? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)]
			: [arg],
	);
	for (let i = 0; i < args.length; i++) {
		const flag = args[i] as string;
		if (flag === "--no-write") {
			options.out = null;
			continue;
		}
		if (!["--games", "--seed", "--pairings", "--out"].includes(flag))
			throw new Error(`Unknown option "${flag}"\n\n${usage}`);
		const value = args[i + 1];
		if (value === undefined) throw new Error(`${flag} needs a value`);
		i++;
		if (flag === "--games") options.games = wholeNumber(flag, value, 1);
		if (flag === "--seed") options.firstSeed = wholeNumber(flag, value, 0);
		if (flag === "--pairings")
			options.pairings = value.split(",").map(parsePairing);
		if (flag === "--out") options.out = value;
	}
	return options;
};

export { defaultOptions, parseArgs, runBalance, schedule, usage };
export type { BalanceOptions, BalanceRun };
