import { describe, expect, it } from "vitest";
import { type FrameRateWatch, createFrameRateWatch } from "./frameRate";

/**
 * Feeds the watch evenly spaced frames at `fps` for `seconds`, starting at
 * `from` ms, and says whether it ever called the frame rate too low.
 */
const play = (
	watch: FrameRateWatch,
	fps: number,
	seconds: number,
	from = 0,
) => {
	let slow = false;
	const frames = Math.round(fps * seconds);
	for (let frame = 0; frame <= frames; frame++) {
		slow = watch.frame(from + (frame * 1000) / fps) || slow;
	}
	return slow;
};

describe("createFrameRateWatch", () => {
	it("calls a grid that keeps drawing at 20 FPS too slow", () => {
		expect(play(createFrameRateWatch(), 20, 10)).toBe(true);
	});

	it("lets a grid that holds 30 FPS keep the full Card", () => {
		expect(play(createFrameRateWatch(), 30, 20)).toBe(false);
	});

	it("lets a grid that holds just above 27 FPS keep the full Card", () => {
		expect(play(createFrameRateWatch(), 27.2, 30)).toBe(false);
	});

	it("doesn't count a slow first second, while the Cards load", () => {
		const watch = createFrameRateWatch();
		const loading = play(watch, 5, 1);
		expect(loading || play(watch, 60, 10, 1000)).toBe(false);
	});

	it("doesn't count slow frames while new Cards load later on", () => {
		const watch = createFrameRateWatch();
		const before = play(watch, 60, 5);
		watch.restart();
		const loading = play(watch, 5, 1, 5050);
		const after = play(watch, 60, 10, 6050);
		expect(before || loading || after).toBe(false);
	});

	it("doesn't count a pause in drawing, such as a hidden tab", () => {
		const watch = createFrameRateWatch();
		const before = play(watch, 60, 3);
		const after = play(watch, 60, 10, 23_000);
		expect(before || after).toBe(false);
	});

	it("still calls a grid too slow after a pause", () => {
		const watch = createFrameRateWatch();
		play(watch, 60, 3);
		expect(play(watch, 20, 10, 23_000)).toBe(true);
	});

	it("doesn't count one long frame in a smooth grid", () => {
		const watch = createFrameRateWatch();
		const before = play(watch, 60, 1.6);
		const after = play(watch, 60, 10, 1900);
		expect(before || after).toBe(false);
	});
});
