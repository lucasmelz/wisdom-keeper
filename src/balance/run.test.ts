import { describe, expect, it } from "vitest";
import { defaultRules } from "../engine";
import type { Pairing } from "./gates";
import { defaultOptions, parseArgs, runBalance, schedule } from "./run";

describe("schedule", () => {
	it("gives each game the next seed and swaps the seats every game", () => {
		expect(schedule(["easy", "hard"], 3, 100)).toEqual([
			{ seed: 100, seats: ["easy", "hard"] },
			{ seed: 101, seats: ["hard", "easy"] },
			{ seed: 102, seats: ["easy", "hard"] },
		]);
	});
});

describe("runBalance", () => {
	const pairings: Pairing[] = [
		["hard", "hard"],
		["easy", "normal"],
	];
	const options = { games: 4, firstSeed: 1, pairings, rules: defaultRules };

	it("plays every pairing and checks the six gates", () => {
		const run = runBalance(options);
		expect(run.matchups.map(({ pairing, games }) => [pairing, games])).toEqual([
			[["hard", "hard"], 4],
			[["easy", "normal"], 4],
		]);
		expect(run.gates.map(({ gate }) => gate)).toEqual([1, 2, 3, 4, 5, 6]);
		// Gate 3 needs Normal v Hard as well.
		expect(run.gates[2]?.status).toBe("skipped");
		expect(run.seeds).toEqual({ first: 1, last: 4 });
		expect(run.rules).toEqual(defaultRules);
	});

	it("gives the same numbers for the same seeds", () => {
		const run = () => runBalance({ ...options, pairings: [["easy", "hard"]] });
		expect(run()).toEqual(run());
	});

	it("reports each matchup as it finishes", () => {
		const done: string[] = [];
		runBalance(options, (stats) => done.push(stats.pairing.join(" v ")));
		expect(done).toEqual(["hard v hard", "easy v normal"]);
	});
});

describe("parseArgs", () => {
	it("defaults to 2,000 games of each matchup from #21, written to docs/balance", () => {
		expect(parseArgs([])).toEqual({ ...defaultOptions, out: "docs/balance" });
		expect(defaultOptions.games).toBe(2000);
		expect(defaultOptions.pairings).toEqual([
			["normal", "normal"],
			["hard", "hard"],
			["easy", "normal"],
			["normal", "hard"],
			["easy", "hard"],
		]);
	});

	it("reads the game count, first seed, pairings and output folder", () => {
		expect(
			parseArgs([
				"--games",
				"50",
				"--seed=7",
				"--pairings",
				"hard:hard,easy:normal",
				"--out",
				"tmp/balance",
			]),
		).toMatchObject({
			games: 50,
			firstSeed: 7,
			pairings: [
				["hard", "hard"],
				["easy", "normal"],
			],
			out: "tmp/balance",
		});
	});

	it("writes nothing with --no-write", () => {
		expect(parseArgs(["--no-write"]).out).toBeNull();
	});

	it.each([
		[["--games", "0"]],
		[["--games", "many"]],
		[["--seed", "-1"]],
		[["--pairings", "hard:expert"]],
		[["--pairings", "hard"]],
		[["--turbo"]],
	])("rejects %j", (argv) => {
		expect(() => parseArgs(argv)).toThrow();
	});
});
