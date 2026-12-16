import { type PlayerView, chooseComputerMove, computerRng } from "../engine";
import { roomTimeouts } from "./peer/config";
import { createFakeClock } from "./session/fakeClock";
import { createFakeNetwork } from "./session/fakeNetwork";
import {
	type GuestSession,
	type GuestSessionOptions,
	createGuestSession,
} from "./session/guestSession";
import {
	type HostSession,
	type HostSessionOptions,
	createHostSession,
} from "./session/hostSession";
import type { Keep } from "./session/keep";
import type { Intent } from "./session/protocol";

// What the Room session tests share: a Host and Guests on one fake network
// and one fake clock, and ways to play their game.

/** Storage a test can look into: JSON, as `localStorage` would keep it. */
const memoryKeep = <Kept>(): Keep<Kept> => {
	let kept: string | null = null;
	return {
		load: () => (kept === null ? null : (JSON.parse(kept) as Kept)),
		save: (value) => {
			kept = JSON.stringify(value);
		},
		forget: () => {
			kept = null;
		},
	};
};

type Network = ReturnType<typeof createFakeNetwork>;

/** One network and clock, and the pages that open a Room on them. */
const createTestRoom = (network: Network = createFakeNetwork()) => {
	const clock = createFakeClock();
	const shared = { clock, timeouts: roomTimeouts };
	return {
		network,
		clock,
		/** A page that hosts the Room, with a fixed seed so every run is the same. */
		openHost: (options: Partial<HostSessionOptions> = {}): HostSession =>
			createHostSession({
				...shared,
				transport: network.host,
				keep: memoryKeep(),
				createSeed: () => 20261212,
				...options,
			}),
		/** A page that opens the Room's link. */
		openGuest: (options: Partial<GuestSessionOptions> = {}): GuestSession =>
			createGuestSession({
				...shared,
				transport: network.visitor(),
				keep: memoryKeep(),
				...options,
			}),
		/** Lets `ms` pass, delivering whatever was sent, and is meanwhile. */
		pass: (ms: number) => {
			network.deliver();
			clock.advance(ms, network.deliver);
		},
	};
};

/** The view, or a failed test if there is none yet. */
const viewOf = (view: PlayerView | null): PlayerView => {
	if (!view) throw new Error("No view of the table yet");
	return view;
};

/** A move the side whose view this is may make now. */
const anyMove = (view: PlayerView): Intent => {
	switch (view.step) {
		case "draw": {
			if (!view.compensationDraw && view.deckSize > 0)
				return { kind: "drawDeck" };
			const slot = view.agora.findIndex((card) => card !== null);
			return { kind: "drawAgora", slot };
		}
		case "play":
			return { kind: "playNothing" };
		case "discard":
			return { kind: "discard", card: view.hand[0] as string };
		case "over":
			throw new Error("The game is over");
	}
};

/**
 * Runs `step` until `done`, failing instead of hanging if that takes longer
 * than any game could.
 */
const repeatUntil = (done: () => boolean, step: () => void) => {
	for (let steps = 0; !done(); steps++) {
		if (steps > 500) throw new Error("Still going after 500 steps");
		step();
	}
};

/**
 * Plays both sides as the Computer would until `done`: the end of the game
 * unless given.
 */
const playUntil = (
	host: HostSession,
	guest: GuestSession,
	deliver: () => void,
	done = () => viewOf(host.view).result !== null,
) => {
	const rngs = [computerRng(7, 0), computerRng(7, 1)];
	repeatUntil(done, () => {
		const seat = viewOf(host.view).toAct;
		const view = viewOf(seat === 0 ? host.view : guest.view);
		const { move, rng } = chooseComputerMove(
			view,
			"normal",
			rngs[seat] as number,
		);
		rngs[seat] = rng;
		const { seat: _, ...intent } = move;
		if (seat === 0) host.move(intent);
		else guest.move(intent);
		deliver();
	});
};

export { anyMove, createTestRoom, memoryKeep, playUntil, repeatUntil, viewOf };
