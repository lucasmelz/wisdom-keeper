import { describe, expect, it } from "vitest";
import { defaultRules } from "../engine";
import { playGame } from "./play";

describe("playGame", () => {
	it("plays a Computer-vs-Computer game to the end and records it", () => {
		const game = playGame(7, ["easy", "hard"], defaultRules);
		expect(game.seed).toBe(7);
		expect(game.sides.map((side) => side.difficulty)).toEqual(["easy", "hard"]);
		const [a, b] = game.sides;
		if (game.winner === null) expect(a.total).toBe(b.total);
		else
			expect(game.sides[game.winner].total).toBeGreaterThanOrEqual(
				game.sides[game.winner === 0 ? 1 : 0].total,
			);
		// 39 Cards to draw, one draw a turn: about 20 turns a side.
		const turns = a.turns + b.turns;
		expect(turns).toBeGreaterThanOrEqual(38);
		expect(a.drewFromDeck + a.drewFromAgora).toBeLessThanOrEqual(a.turns);
		expect(a.playedNothing).toBeLessThanOrEqual(a.turns);
	});

	it("replays identically from its seed", () => {
		expect(playGame(11, ["normal", "hard"], defaultRules)).toEqual(
			playGame(11, ["normal", "hard"], defaultRules),
		);
		expect(playGame(11, ["normal", "hard"], defaultRules)).not.toEqual(
			playGame(12, ["normal", "hard"], defaultRules),
		);
	});
});
