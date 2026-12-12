import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultSettings, useSettings } from "../app/settings";
import { playSound } from "./sound";

// The shared sound effects: each plays one of the game's mp3 files, and only
// while the player has sound effects on. Audio is faked: happy-dom plays
// nothing.

const played: string[] = [];

class FakeAudio {
	src: string;
	currentTime = 0;
	constructor(src: string) {
		this.src = src;
	}
	play() {
		played.push(this.src);
		return Promise.resolve();
	}
}

beforeEach(() => {
	played.length = 0;
	vi.stubGlobal("Audio", FakeAudio);
	useSettings.setState(defaultSettings);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("playSound", () => {
	it("plays each sound from today's mp3 files", () => {
		playSound("draw");
		playSound("drop");
		playSound("combination");
		playSound("victory");
		playSound("gameover");

		expect(played).toEqual([
			"assets/sounds/drawing.mp3",
			"assets/sounds/dropping-card.mp3",
			"assets/sounds/connection.mp3",
			"assets/sounds/victory.mp3",
			"assets/sounds/gameover.mp3",
		]);
	});

	it("stays silent while sound effects are off", () => {
		useSettings.getState().setSoundEffects(false);

		playSound("draw");
		playSound("combination");

		expect(played).toEqual([]);
	});

	it("plays a sound again from the start", () => {
		playSound("drop");
		playSound("drop");

		expect(played).toEqual([
			"assets/sounds/dropping-card.mp3",
			"assets/sounds/dropping-card.mp3",
		]);
	});

	it("plays nothing where there is no audio at all", () => {
		vi.stubGlobal("Audio", undefined);

		expect(() => playSound("draw")).not.toThrow();
	});

	it("keeps going when the browser blocks the sound", () => {
		vi.stubGlobal(
			"Audio",
			class {
				currentTime = 0;
				play() {
					return Promise.reject(new Error("NotAllowedError"));
				}
			},
		);

		expect(() => playSound("victory")).not.toThrow();
	});
});
