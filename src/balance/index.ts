// The balance harness behind `npm run balance` (issue #21): seeded
// Computer-vs-Computer games, measured against six gates. Run by hand,
// never in CI; its own tests only check the measuring.
export { checkGates, measure } from "./gates";
export type { GateResult, MatchupStats, Pairing } from "./gates";
export { playGame } from "./play";
export type { GameRecord, SideRecord } from "./play";
export { renderReport } from "./report";
export { defaultOptions, parseArgs, runBalance, schedule, usage } from "./run";
export type { BalanceOptions, BalanceRun } from "./run";
