import type { Clock } from "./session/clock";

/** The clock a Room runs on in the app: the browser's own timers. */
const browserClock: Clock = {
	now: () => performance.now(),
	setTimeout: (run, ms) => setTimeout(run, ms),
	clearTimeout: (timer) =>
		clearTimeout(timer as ReturnType<typeof setTimeout> | undefined),
};

export { browserClock };
