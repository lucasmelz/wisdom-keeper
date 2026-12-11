// `npm run balance`: plays seeded Computer-vs-Computer games, prints the
// report against the six balance gates and saves it under docs/balance/ as
// Markdown and JSON. Run by hand when tuning the rules config; it is not part
// of CI. `npm run balance -- --help` lists the options.
//
// The engine's imports leave out file extensions, which Node can't resolve,
// so the harness is loaded through Vite's module runner.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runnerImport } from "vite";

type Balance = typeof import("../src/balance/index.ts");

const root = join(import.meta.dirname, "..");
const { module: balance } = await runnerImport<Balance>(
	join(root, "src", "balance", "index.ts"),
	{ root, configFile: false, logLevel: "error" },
);

const argv = process.argv.slice(2);
if (argv.includes("--help")) {
	console.log(balance.usage);
	process.exit(0);
}

let options: ReturnType<Balance["parseArgs"]>;
try {
	options = balance.parseArgs(argv);
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exit(2);
}

const started = performance.now();
console.error(
	`Playing ${options.games} games for each of ${options.pairings.length} pairings…`,
);
const run = balance.runBalance(options, (stats) => {
	const seconds = ((performance.now() - started) / 1000).toFixed(0);
	console.error(`  ${stats.pairing.join(" v ")} done (${seconds} s)`);
});

// The local date, so a report is named for the day it was run.
const now = new Date();
const date = [
	now.getFullYear(),
	String(now.getMonth() + 1).padStart(2, "0"),
	String(now.getDate()).padStart(2, "0"),
].join("-");
const report = balance.renderReport(run, date);
console.log(report);

if (options.out !== null) {
	const folder = resolve(root, options.out);
	mkdirSync(folder, { recursive: true });
	writeFileSync(join(folder, `${date}.md`), report);
	writeFileSync(
		join(folder, `${date}.json`),
		`${JSON.stringify({ date, ...run }, null, "\t")}\n`,
	);
	console.error(`Saved ${join(options.out, `${date}.md`)} and its .json`);
}

// A failed gate fails the command, so a script can act on it.
if (run.gates.some((gate) => gate.status === "fail")) process.exitCode = 1;
