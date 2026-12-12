import type { RoomNetwork } from "./network";
import { type FakeNetwork, createFakeNetwork } from "./session/fakeNetwork";

// An in-memory network for testing Room pages: each `browser()` is one tab's
// network, all of them on the same fake channel. The signalling server
// answers at once (on the next microtask); messages wait for `deliver()`, as
// in the sessions' fake network.

type FakeRoomNetwork = {
	/** A new browser tab's network. */
	browser: () => RoomNetwork;
	/** Runs every queued open, message and close until all is quiet. */
	deliver: () => void;
	/** The channel under every browser, to watch or reach it directly. */
	channel: FakeNetwork;
};

const createFakeRoomNetwork = (
	channel: FakeNetwork = createFakeNetwork(),
): FakeRoomNetwork => ({
	channel,
	deliver: channel.deliver,
	browser: () => {
		let hosting = false;
		return {
			openHost: async () => {
				hosting = true;
				return channel.host;
			},
			openGuest: async () => channel.visitor(),
			close: () => {
				if (hosting) channel.host.close();
			},
		};
	},
});

/**
 * A network that never reaches the signalling server, for tests that open a
 * Room's page without playing in it: the Room stays Connecting.
 */
const offlineRoomNetwork = (): Promise<RoomNetwork> => new Promise(() => {});

export { createFakeRoomNetwork, offlineRoomNetwork };
export type { FakeRoomNetwork };
