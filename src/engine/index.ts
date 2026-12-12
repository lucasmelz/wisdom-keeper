// The Versus rules engine: pure TypeScript, lint-banned from importing React
// or Three.js. Its interface is the main test seam.
export { chooseComputerMove, computerRng } from "./computer";
export {
	IllegalMoveError,
	applyMove,
	createGame,
	legalMoves,
	otherSeat,
	pointsIfPlayed,
} from "./game";
export type { IllegalMoveReason } from "./game";
export { nextRandom } from "./random";
export type { RngState } from "./random";
export { defaultRules } from "./rules";
export type * from "./rules";
export type * from "./types";
export { playerView } from "./view";
