import { useEffect, useMemo } from "react";

/**
 * Loops the music at `src`, or plays nothing when `src` is null. Browsers
 * block audio until the player interacts with the page, so a blocked start is
 * retried on the next click, tap or key press.
 */
export const useMusic = (src: string | null) => {
	const audio = useMemo(() => {
		if (!src) return null;
		const element = new Audio(src);
		element.loop = true;
		return element;
	}, [src]);

	useEffect(() => {
		if (!audio) return;
		const play = () => {
			if (audio.paused) audio.play()?.catch(() => {});
		};
		play();
		window.addEventListener("pointerdown", play);
		window.addEventListener("keydown", play);
		return () => {
			window.removeEventListener("pointerdown", play);
			window.removeEventListener("keydown", play);
			audio.pause();
		};
	}, [audio]);
};
