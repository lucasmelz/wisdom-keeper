import type { RematchAction } from "./protocol";

// A rematch on the ledger, as one side of a Room sees it. The Host and the
// Guest keep one of these each; the rules are the same on both sides, except
// that only the Host starts the new game once both agree.
//
// When answers cross on the wire, the Host's side decides: a Guest that
// cancels while the Host's accept is on its way still gets the new game, and
// an accept that arrives after the Host cancelled starts nothing.

/**
 * - `none`: no offer stands.
 * - `offered`: this side offered and waits for an answer.
 * - `received`: the opponent offered; this side may accept or decline.
 * - `declined`: the opponent declined this side's offer. It may offer again.
 * - `left`: the opponent left the Room. No rematch any more.
 */
type RematchStatus = "none" | "offered" | "received" | "declined" | "left";

type RematchOptions = {
	/** Sends this side's action to the opponent. */
	send: (action: RematchAction) => void;
	/** True once the game is over: a rematch is offered on the ledger only. */
	over: () => boolean;
	/** Both sides agreed: the Host deals the new game, the Guest waits for it. */
	agreed: () => void;
	/** The status changed. */
	changed: () => void;
};

/** What a Room's Host and Guest sessions each offer for the ledger. */
type RematchControls = {
	/** Counts the Room's games from 1, once the first is on: a rematch is the next. */
	readonly game: number;
	/** Where a rematch stands, once the game is over. */
	readonly rematch: RematchStatus;
	/** Offers a rematch, or accepts the opponent's if it offered first. */
	offerRematch: () => void;
	/** Accepts the opponent's offer: the Host deals the new game. */
	acceptRematch: () => void;
	/** Turns down the opponent's offer; the opponent is told. */
	declineRematch: () => void;
	/** Withdraws this side's offer. */
	cancelRematch: () => void;
	/** Leaves the Room: tells the opponent, then closes the connection. */
	leave: () => void;
};

type Rematch = {
	readonly status: RematchStatus;
	/** Something this side did on the ledger. */
	act: (action: RematchAction) => void;
	/** Something the opponent did, as it arrived. */
	heard: (action: RematchAction) => void;
	/** The opponent left the Room. */
	left: () => void;
	/** A new game started: no offer stands. */
	reset: () => void;
};

const createRematch = ({
	send,
	over,
	agreed,
	changed,
}: RematchOptions): Rematch => {
	let status: RematchStatus = "none";

	const become = (next: RematchStatus) => {
		status = next;
		changed();
	};

	const agree = () => {
		status = "none";
		agreed();
		changed();
	};

	return {
		get status() {
			return status;
		},
		act: (action) => {
			if (!over() || status === "left") return;
			switch (action) {
				case "offer":
					// Offering what the opponent already offered is accepting it.
					if (status === "received") {
						send("accept");
						agree();
					} else if (status !== "offered") {
						send("offer");
						become("offered");
					}
					return;
				case "accept":
					if (status !== "received") return;
					send("accept");
					agree();
					return;
				case "decline":
					if (status !== "received") return;
					send("decline");
					become("none");
					return;
				case "cancel":
					if (status !== "offered") return;
					send("cancel");
					become("none");
					return;
			}
		},
		heard: (action) => {
			if (!over() || status === "left") return;
			switch (action) {
				case "offer":
					// Both offered at once: that is a rematch.
					if (status === "offered") agree();
					else if (status !== "received") become("received");
					return;
				case "accept":
					if (status === "offered") agree();
					return;
				case "decline":
					if (status === "offered") become("declined");
					return;
				case "cancel":
					if (status === "received") become("none");
					return;
			}
		},
		left: () => {
			if (status !== "left") become("left");
		},
		reset: () => {
			status = "none";
		},
	};
};

export { createRematch };
export type { Rematch, RematchControls, RematchStatus };
