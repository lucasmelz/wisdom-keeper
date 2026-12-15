// Time, as a Room's sessions know it. They never touch the browser's timers:
// the app hands them a clock that wraps those, and tests one they advance by
// hand.

/** Names a running timer, to stop it. Whatever the clock likes. */
type TimerId = unknown;

type Clock = {
	/** The time now, in milliseconds. Only differences mean anything. */
	now: () => number;
	/** Runs `run` once, after `ms` milliseconds. */
	setTimeout: (run: () => void, ms: number) => TimerId;
	clearTimeout: (timer: TimerId) => void;
};

/**
 * How long each step of a Room's connection may take, in milliseconds. The
 * values, and what each one is for, are in the PeerJS config module.
 */
type RoomTimeouts = Readonly<
	Record<
		| "signallingStillTryingAfter"
		| "signallingGiveUpAfter"
		| "signallingRetryEvery"
		| "newGuestGiveUpAfter"
		| "peerOpenGiveUpAfter"
		| "rejoinRedialEvery"
		| "rejoinDialGiveUpAfter"
		| "rejoinGiveUpAfter"
		| "reclaimGiveUpAfter"
		| "opponentGraceFor"
		| "wakeAnswerWithin",
		number
	>
>;

/** One timer that runs at most one thing at a time. */
type Timer = {
	readonly running: boolean;
	/** Runs `run` after `ms`, instead of whatever the timer was to run. */
	start: (ms: number, run: () => void) => void;
	stop: () => void;
};

const createTimer = (clock: Clock): Timer => {
	let id: TimerId = null;
	let running = false;
	const stop = () => {
		if (running) clock.clearTimeout(id);
		running = false;
	};
	return {
		get running() {
			return running;
		},
		start: (ms, run) => {
			stop();
			running = true;
			id = clock.setTimeout(() => {
				running = false;
				run();
			}, ms);
		},
		stop,
	};
};

export { createTimer };
export type { Clock, RoomTimeouts, Timer, TimerId };
