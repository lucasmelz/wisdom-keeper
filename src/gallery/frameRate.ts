/** Below this frame rate, a little under 30 FPS, the grid draws too slowly. */
const minFps = 27;
/** How long after the first frame the scene may stay slow while it loads. */
const loadingMs = 1500;
/** How long a stretch of frames the frame rate is judged over. */
const spanMs = 3000;
/**
 * A gap between frames this long means drawing paused, as in a hidden tab,
 * rather than one slow frame: judging starts again from the next frame.
 */
const pauseMs = 1000;

/**
 * Watches how fast a scene draws, frame by frame. Once the frame rate has
 * stayed too low for a few seconds, it says so, and keeps saying so.
 */
const createFrameRateWatch = () => {
	let started: number | undefined;
	/** When the stretch being judged started, and its frames since. */
	let spanStart: number | undefined;
	let frames = 0;
	let last: number | undefined;
	let slow = false;
	/** Waits out the loading time again before judging. */
	const restart = () => {
		started = undefined;
		spanStart = undefined;
		frames = 0;
	};
	return {
		/** New Cards are loading: their first frames don't count. */
		restart,
		/** Notes a frame drawn at `now` ms; true once the scene is too slow. */
		frame(now: number): boolean {
			if (slow) return true;
			const paused = last !== undefined && now - last >= pauseMs;
			last = now;
			if (paused) {
				spanStart = undefined;
				frames = 0;
			}
			started ??= now;
			if (now - started < loadingMs) return false;
			spanStart ??= now;
			const elapsed = now - spanStart;
			if (elapsed < spanMs) {
				frames++;
				return false;
			}
			slow = (frames * 1000) / elapsed < minFps;
			// This frame closes one stretch and opens the next.
			spanStart = now;
			frames = 1;
			return slow;
		},
	};
};

type FrameRateWatch = ReturnType<typeof createFrameRateWatch>;

export { createFrameRateWatch };
export type { FrameRateWatch };
