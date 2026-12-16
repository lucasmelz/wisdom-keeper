import type { Clock } from "./clock";

// A clock for testing Room sessions: it stands still until a test advances it.

type FakeClock = Clock & {
	/**
	 * Moves the time on by `ms`, running every timer that comes due on the way
	 * in order. `settle` runs after each one, and once at the end: a test
	 * passes the fake network's `deliver`, so answers arrive as they would.
	 */
	advance: (ms: number, settle?: () => void) => void;
};

const createFakeClock = (): FakeClock => {
	let now = 0;
	let ids = 0;
	const timers = new Map<number, { at: number; run: () => void }>();
	/** The timer due first by `until`; the older one when two are due at once. */
	const next = (until: number) =>
		[...timers]
			.filter(([, timer]) => timer.at <= until)
			.sort(([a, one], [b, other]) => one.at - other.at || a - b)[0];
	return {
		now: () => now,
		setTimeout: (run, ms) => {
			ids += 1;
			timers.set(ids, { at: now + ms, run });
			return ids;
		},
		clearTimeout: (timer) => {
			timers.delete(timer as number);
		},
		advance: (ms, settle = () => {}) => {
			const until = now + ms;
			for (let due = next(until); due; due = next(until)) {
				const [id, timer] = due;
				timers.delete(id);
				now = timer.at;
				timer.run();
				settle();
			}
			now = until;
			settle();
		},
	};
};

export { createFakeClock };
export type { FakeClock };
