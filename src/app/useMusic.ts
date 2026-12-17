import { useEffect, useMemo } from "react";

/** How long the music takes to fade in or out, in milliseconds. */
const fadeMs = 400;

/** Moves the volume to `to` over `fadeMs`, then calls `done`; returns a cancel. */
const fade = (audio: HTMLAudioElement, to: number, done?: () => void) => {
	const from = audio.volume;
	const start = performance.now();
	let frame = 0;
	const step = (now: number) => {
		const progress = Math.min(1, (now - start) / fadeMs);
		audio.volume = from + (to - from) * progress;
		if (progress < 1) frame = requestAnimationFrame(step);
		else done?.();
	};
	frame = requestAnimationFrame(step);
	return () => cancelAnimationFrame(frame);
};

/**
 * Loops the music at `src`, or plays nothing when `src` is null. Switching
 * `on` fades the music out and pauses it, or plays it on from there and fades
 * it in, rather than cutting it. Browsers block audio until the player
 * interacts with the page, so a blocked start is retried on the next click,
 * tap or key press.
 */
export const useMusic = (src: string | null, on = true) => {
	const audio = useMemo(() => {
		if (!src) return null;
		const element = new Audio(src);
		element.loop = true;
		// Loaded once it plays, so music that is off costs no download.
		element.preload = "none";
		return element;
	}, [src]);

	// Another piece, or none: this one stops.
	useEffect(() => () => audio?.pause(), [audio]);

	useEffect(() => {
		if (!audio) return;
		if (!on) {
			if (audio.paused) return;
			return fade(audio, 0, () => audio.pause());
		}
		if (audio.paused) audio.volume = 0;
		const play = () => {
			if (audio.paused) audio.play()?.catch(() => {});
		};
		play();
		window.addEventListener("pointerdown", play);
		window.addEventListener("keydown", play);
		const cancel = fade(audio, 1);
		return () => {
			window.removeEventListener("pointerdown", play);
			window.removeEventListener("keydown", play);
			cancel();
		};
	}, [audio, on]);
};
