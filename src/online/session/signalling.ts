import { type Clock, type RoomTimeouts, createTimer } from "./clock";
import type { SignallingHandlers } from "./transport";

// Keeps a session in touch with the signalling server: one attempt at a
// time, and another a little later whenever one fails or the server is lost.

type SignallingOptions = {
	clock: Clock;
	timeouts: RoomTimeouts;
	/** Makes one attempt: the session's transport's `open`. */
	open: (handlers: SignallingHandlers) => void;
	/** The server is reached, for the first time or again. */
	reached: () => void;
	/** The server was reached, and is lost. The next attempt follows by itself. */
	lost: () => void;
};

type Signalling = {
	/** True while the server is there. */
	readonly up: boolean;
	/** Tries now, unless the server is there or an attempt is under way. */
	reach: () => void;
	/** Makes no more attempts, and tells the session nothing more. */
	stop: () => void;
};

const createSignalling = ({
	clock,
	timeouts,
	open,
	reached,
	lost,
}: SignallingOptions): Signalling => {
	let state: "down" | "trying" | "up" | "stopped" = "down";
	const retry = createTimer(clock);

	const reach = () => {
		if (state !== "down") return;
		retry.stop();
		state = "trying";
		open({
			open: () => {
				if (state !== "trying") return;
				state = "up";
				reached();
			},
			lost: () => {
				if (state === "stopped") return;
				const wasUp = state === "up";
				state = "down";
				retry.start(timeouts.signallingRetryEvery, reach);
				if (wasUp) lost();
			},
		});
	};

	return {
		get up() {
			return state === "up";
		},
		reach,
		stop: () => {
			state = "stopped";
			retry.stop();
		},
	};
};

export { createSignalling };
export type { Signalling };
