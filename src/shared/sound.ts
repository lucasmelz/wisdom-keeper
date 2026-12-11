import { useSettings } from "../app/settings";

// Sound effects shared by the new modes, reusing the game's mp3 files. Each
// checks the player's sound effects setting. Historic mode keeps its own
// audio calls.

type Sound = "draw" | "drop" | "combination" | "victory" | "gameover";

const files: Record<Sound, string> = {
	draw: "assets/sounds/drawing.mp3",
	drop: "assets/sounds/dropping-card.mp3",
	combination: "assets/sounds/connection.mp3",
	victory: "assets/sounds/victory.mp3",
	gameover: "assets/sounds/gameover.mp3",
};

/**
 * Plays a sound effect from its start, unless sound effects are off. A sound
 * the browser blocks (before the player has interacted) is skipped, and
 * nothing plays where there is no audio.
 */
const playSound = (sound: Sound) => {
	if (!useSettings.getState().soundEffects) return;
	// No audio where there's no browser, such as the engine tests in Node.
	if (typeof Audio === "undefined") return;
	// A new element each time, so the same sound can overlap itself.
	new Audio(files[sound]).play()?.catch(() => {});
};

export { playSound };
export type { Sound };
