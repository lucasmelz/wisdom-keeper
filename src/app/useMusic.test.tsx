import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMusic } from "./useMusic";

// The menu music, with Audio faked: happy-dom plays nothing. Each animation
// frame comes a whole fade later, so a fade ends on its first frame.

class FakeAudio {
	static made: FakeAudio[] = [];
	loop = false;
	preload = "auto";
	volume = 1;
	paused = true;
	constructor(readonly src: string) {
		FakeAudio.made.push(this);
	}
	play() {
		this.paused = false;
		return Promise.resolve();
	}
	pause() {
		this.paused = true;
	}
}

beforeEach(() => {
	FakeAudio.made = [];
	vi.stubGlobal("Audio", FakeAudio);
	vi.stubGlobal("requestAnimationFrame", (step: FrameRequestCallback) =>
		setTimeout(() => step(performance.now() + 1_000)),
	);
	vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("menu music", () => {
	it("fades out and pauses when switched off, and plays on when back on", async () => {
		const { rerender } = renderHook(({ on }) => useMusic("song.mp3", on), {
			initialProps: { on: true },
		});
		const [audio] = FakeAudio.made;
		if (!audio) throw new Error("No music");
		await waitFor(() => expect(audio.volume).toBe(1));
		expect(audio.paused).toBe(false);

		rerender({ on: false });
		expect(audio.paused).toBe(false);
		await waitFor(() => expect(audio.paused).toBe(true));
		expect(audio.volume).toBe(0);

		rerender({ on: true });
		expect(audio.paused).toBe(false);
		await waitFor(() => expect(audio.volume).toBe(1));
		expect(FakeAudio.made).toHaveLength(1);
	});

	it("doesn't start while switched off", () => {
		renderHook(() => useMusic("song.mp3", false));

		expect(FakeAudio.made[0]?.paused).toBe(true);
	});
});
