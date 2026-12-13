import { describe, expect, it } from "vitest";
import { type PlayerView, chooseComputerMove, computerRng } from "../../engine";
import { createFakeNetwork } from "./fakeNetwork";
import { type GuestSession, createGuestSession } from "./guestSession";
import { type HostSession, createHostSession } from "./hostSession";
import type { Intent, SeenEvent } from "./protocol";

// A Room's Host and Guest sessions, joined by an in-memory network. Nothing
// reaches the other side until `network.deliver()`.

/** A Host waiting in its Room, with a fixed seed so every run is the same. */
const openRoom = () => {
	const network = createFakeNetwork();
	const host = createHostSession({
		transport: network.host,
		createSeed: () => 20261212,
	});
	return { network, host };
};

/** A Room whose Guest has joined. */
const joinedRoom = () => {
	const { network, host } = openRoom();
	const guest = createGuestSession({ transport: network.visitor() });
	network.deliver();
	return { network, host, guest };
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

/** The view, or a failed test if there is none yet. */
const viewOf = (view: PlayerView | null): PlayerView => {
	if (!view) throw new Error("No view of the table yet");
	return view;
};

/** Plays both sides as the Computer would, until the game is over. */
const playToTheEnd = (
	host: HostSession,
	guest: GuestSession,
	deliver: () => void,
) => {
	const rngs = [computerRng(7, 0), computerRng(7, 1)];
	repeatUntil(
		() => viewOf(host.view).result !== null,
		() => {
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
		},
	);
};

describe("starting a Room", () => {
	it("waits for a friend, then starts by itself once the Guest joins", () => {
		const { network, host } = openRoom();
		expect(host.status).toBe("waiting");
		expect(host.view).toBeNull();

		const guest = createGuestSession({ transport: network.visitor() });
		expect(guest.status).toBe("joining");
		network.deliver();

		expect(host.status).toBe("playing");
		expect(guest.status).toBe("playing");
		const hostView = host.view;
		const guestView = guest.view;
		if (!hostView || !guestView) throw new Error("Both sides see the table");
		expect(hostView.seat).toBe(0);
		expect(guestView.seat).toBe(1);
		// The same table, seen from each side.
		expect(guestView.hand).toHaveLength(hostView.opponentHandSize);
		expect(guestView.opponentHandSize).toBe(hostView.hand.length);
		expect(guestView.agora).toEqual(hostView.agora);
		expect(guestView.deckSize).toBe(hostView.deckSize);
		expect(guestView.toAct).toBe(hostView.toAct);
		expect(guest.sequence).toBe(1);
	});

	it("shows Versions differ on both sides when the protocols don't match, and doesn't start", () => {
		const { network, host } = openRoom();
		const guest = createGuestSession({
			transport: network.visitor(),
			version: 999,
		});
		network.deliver();

		expect(host.status).toBe("versionsDiffer");
		expect(guest.status).toBe("versionsDiffer");
		expect(host.state).toBeNull();
		expect(guest.view).toBeNull();
	});

	it("opens the Room again when the Guest with the other version leaves, so a refreshed Guest can join", () => {
		const { network, host } = openRoom();
		const stale = createGuestSession({
			transport: network.visitor(),
			version: 999,
		});
		network.deliver();
		expect(host.status).toBe("versionsDiffer");

		// The Guest refreshes onto the Host's version.
		stale.leave();
		network.deliver();
		expect(host.status).toBe("waiting");
		const refreshed = createGuestSession({ transport: network.visitor() });
		network.deliver();

		expect(refreshed.status).toBe("playing");
		expect(host.status).toBe("playing");
	});

	it("tells anyone else who opens the link that the Room is full", () => {
		const { network, host, guest } = joinedRoom();
		const stateBefore = host.state;

		const third = createGuestSession({ transport: network.visitor() });
		network.deliver();

		expect(third.status).toBe("roomFull");
		expect(third.view).toBeNull();
		// The game goes on for the two players, untouched.
		expect(guest.status).toBe("playing");
		expect(host.state).toEqual(stateBefore);
		third.move({ kind: "drawDeck" });
		network.deliver();
		expect(host.state).toEqual(stateBefore);
	});

	it("frees the Room when a visitor leaves before the game starts", () => {
		const { network, host } = openRoom();
		// A visitor whose hello never comes, then who closes the tab.
		const silent = network.visitor().connect({
			open: () => {},
			receive: () => {},
			close: () => {},
			error: () => {},
		});
		network.deliver();
		silent.close();
		network.deliver();
		expect(host.status).toBe("waiting");

		const guest = createGuestSession({ transport: network.visitor() });
		network.deliver();
		expect(guest.status).toBe("playing");
		expect(host.status).toBe("playing");
	});
});

describe("moves in a Room", () => {
	/** A joined Room, played on by the Host until the Guest is to act. */
	const guestToAct = () => {
		const room = joinedRoom();
		repeatUntil(
			() => viewOf(room.host.view).toAct === 1,
			() => {
				room.host.move(anyMove(viewOf(room.host.view)));
				room.network.deliver();
			},
		);
		return room;
	};

	it("applies a legal intent from the Guest once the Host confirms it", () => {
		const { network, host, guest } = guestToAct();
		const handBefore = viewOf(guest.view).hand.length;
		const sequenceBefore = guest.sequence;
		const updates: SeenEvent[][] = [];
		guest.subscribe((events) => updates.push(events));

		const intent = anyMove(viewOf(guest.view));
		guest.move(intent);
		// Pending until the Host's snapshot comes back: no prediction.
		expect(guest.pending).toEqual(intent);
		expect(viewOf(guest.view).hand).toHaveLength(handBefore);

		network.deliver();
		expect(guest.pending).toBeNull();
		expect(guest.sequence).toBe(sequenceBefore + 1);
		expect(viewOf(guest.view).hand).toHaveLength(handBefore + 1);
		expect(viewOf(host.view).opponentHandSize).toBe(handBefore + 1);
		expect(updates.at(-1)?.[0]).toMatchObject({ kind: "draw", seat: 1 });
	});

	it("rejects an illegal intent and changes nothing", () => {
		const { network, host, guest } = guestToAct();
		const stateBefore = host.state;
		const viewBefore = guest.view;
		const sequenceBefore = guest.sequence;

		// Playing a Card on the Draw step isn't allowed.
		const card = viewOf(guest.view).hand[0] as string;
		guest.move({ kind: "play", card });
		network.deliver();

		expect(guest.pending).toBeNull();
		expect(guest.rejected).toBe("wrong-step");
		expect(guest.sequence).toBe(sequenceBefore);
		expect(guest.view).toEqual(viewBefore);
		expect(host.state).toEqual(stateBefore);
	});

	it("keeps an intent pending until the Host answers it, whatever else arrives first", () => {
		const { network, host, guest } = joinedRoom();
		repeatUntil(
			() => viewOf(host.view).toAct === 0 && viewOf(host.view).step === "draw",
			() => {
				guest.move(anyMove(viewOf(guest.view)));
				network.deliver();
			},
		);
		// The Guest asks out of turn while the Host draws: the Host's snapshot
		// reaches the Guest before the answer to its intent.
		const pendingSeen: unknown[] = [];
		guest.subscribe(() => pendingSeen.push(guest.pending));
		guest.move({ kind: "drawDeck" });
		host.move({ kind: "drawDeck" });
		network.deliver();

		expect(pendingSeen).toEqual([
			{ kind: "drawDeck" }, // Sent.
			{ kind: "drawDeck" }, // The Host's own draw: still waiting.
			null, // The answer: rejected.
		]);
		expect(guest.rejected).toBe("not-your-turn");
	});

	it("rejects an intent made out of turn", () => {
		const { network, host, guest } = joinedRoom();
		repeatUntil(
			() => viewOf(host.view).toAct === 0,
			() => {
				guest.move(anyMove(viewOf(guest.view)));
				network.deliver();
			},
		);
		const stateBefore = host.state;

		guest.move({ kind: "drawDeck" });
		network.deliver();

		expect(guest.rejected).toBe("not-your-turn");
		expect(host.state).toEqual(stateBefore);
	});

	it("sends the Guest a snapshot, its events and the next number after every change", () => {
		const received: unknown[] = [];
		const network = createFakeNetwork({
			watch: (message, direction) => {
				if (direction.to === "visitor") received.push(message);
			},
		});
		const host = createHostSession({
			transport: network.host,
			createSeed: () => 7,
		});
		const guest = createGuestSession({ transport: network.visitor() });
		network.deliver();

		let changes = 1; // The start of the game.
		repeatUntil(
			() => viewOf(host.view).result !== null,
			() => {
				const view = viewOf(host.view);
				if (view.toAct === 0) host.move(anyMove(view));
				else guest.move(anyMove(viewOf(guest.view)));
				network.deliver();
				changes += 1;
			},
		);

		const snapshots = received.filter(
			(message) => (message as { type: string }).type === "snapshot",
		) as { sequence: number; events: SeenEvent[] }[];
		expect(snapshots.map((snapshot) => snapshot.sequence)).toEqual(
			Array.from({ length: changes }, (_, index) => index + 1),
		);
		// The start has no move behind it; every other snapshot has its move's.
		expect(snapshots[0]?.events).toEqual([]);
		for (const snapshot of snapshots.slice(1))
			expect(snapshot.events.length).toBeGreaterThan(0);
		expect(snapshots.at(-1)?.events.at(-1)?.kind).toBe("gameOver");
		expect(guest.view?.result).toEqual(host.view?.result);
	});
});

/** Every key and every string value in a message, however deep. */
const contentsOf = (data: unknown): { keys: string[]; strings: string[] } => {
	const keys: string[] = [];
	const strings: string[] = [];
	const walk = (value: unknown) => {
		if (typeof value === "string") strings.push(value);
		else if (Array.isArray(value)) value.forEach(walk);
		else if (typeof value === "object" && value !== null)
			for (const [key, inner] of Object.entries(value)) {
				keys.push(key);
				walk(inner);
			}
	};
	walk(data);
	return { keys, strings };
};

describe("what the Guest may know", () => {
	it.each([1, 2, 3])(
		"never receives the Host's Hand or the Deck order, in any message of a whole game (seed %i)",
		(seed) => {
			let checked = 0;
			let hiddenDraws = 0;
			/** Every Card that has been face up on the table: the Guest saw it. */
			const faceUp = new Set<string>();
			const network = createFakeNetwork({
				watch: (message, direction) => {
					if (direction.to !== "visitor") return;
					// What the Guest may not know at the moment the Host sends this:
					// the Deck, and the Host's Cards that were never face up (dealt,
					// or drawn from the Deck).
					const state = host.state;
					if (state)
						for (const card of [
							...state.agora,
							...state.sides[0].area,
							...state.sides[1].area,
							...state.discards,
						])
							if (card !== null) faceUp.add(card);
					const hidden = new Set(
						state
							? [...state.sides[0].hand, ...state.deck].filter(
									(card) => !faceUp.has(card),
								)
							: [],
					);
					const { keys, strings } = contentsOf(message);
					expect(strings.filter((value) => hidden.has(value))).toEqual([]);
					expect(keys).not.toContain("deck");
					expect(keys).not.toContain("rng");
					expect(keys).not.toContain("seed");
					checked += 1;
					for (const event of (message as { events?: SeenEvent[] }).events ??
						[])
						if (event.kind === "draw" && event.card === null) hiddenDraws += 1;
				},
			});
			const host = createHostSession({
				transport: network.host,
				createSeed: () => seed,
			});
			const guest = createGuestSession({ transport: network.visitor() });
			network.deliver();

			// Both sides play as the Computer would, so Cards go everywhere.
			const rngs = [computerRng(seed, 0), computerRng(seed, 1)];
			repeatUntil(
				() => viewOf(host.view).result !== null,
				() => {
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
					network.deliver();
				},
			);

			expect(guest.view?.result).toEqual(host.view?.result);
			expect(checked).toBeGreaterThan(20);
			// The Host did draw from the Deck, and the Guest wasn't told what.
			expect(hiddenDraws).toBeGreaterThan(0);
		},
	);

	it("tells the Guest which Card it drew from the Deck itself", () => {
		const { network, host, guest } = joinedRoom();
		repeatUntil(
			() => viewOf(host.view).toAct === 1 && viewOf(host.view).step === "draw",
			() => {
				host.move(anyMove(viewOf(host.view)));
				network.deliver();
			},
		);
		const events: SeenEvent[] = [];
		guest.subscribe((update) => events.push(...update));
		guest.move({ kind: "drawDeck" });
		network.deliver();

		const draw = events.find((event) => event.kind === "draw");
		expect(draw?.card).not.toBeNull();
		expect(viewOf(guest.view).hand).toContain(draw?.card);
	});
});

describe("a rematch on the ledger", () => {
	/** A joined Room whose game both sides played to the end. */
	const finishedRoom = () => {
		const room = joinedRoom();
		playToTheEnd(room.host, room.guest, room.network.deliver);
		return room;
	};

	it("starts a new game on both sides when the offer is accepted", () => {
		const { network, host, guest } = finishedRoom();
		expect(host.game).toBe(1);
		expect(guest.game).toBe(1);

		guest.offerRematch();
		expect(guest.rematch).toBe("offered");
		network.deliver();
		expect(host.rematch).toBe("received");

		host.acceptRematch();
		network.deliver();

		expect(host.game).toBe(2);
		expect(guest.game).toBe(2);
		expect(host.rematch).toBe("none");
		expect(guest.rematch).toBe("none");
		expect(viewOf(host.view).result).toBeNull();
		expect(viewOf(guest.view).result).toBeNull();
		expect(viewOf(guest.view).hand).toHaveLength(
			viewOf(host.view).opponentHandSize,
		);
	});

	it("tells the offerer when the offer is declined, and lets them offer again", () => {
		const { network, host, guest } = finishedRoom();
		host.offerRematch();
		network.deliver();
		expect(guest.rematch).toBe("received");

		guest.declineRematch();
		network.deliver();
		expect(guest.rematch).toBe("none");
		expect(host.rematch).toBe("declined");
		expect(host.game).toBe(1);

		host.offerRematch();
		network.deliver();
		expect(host.rematch).toBe("offered");
		expect(guest.rematch).toBe("received");
	});

	it("withdraws an offer the offerer cancels", () => {
		const { network, host, guest } = finishedRoom();
		guest.offerRematch();
		network.deliver();
		expect(host.rematch).toBe("received");

		guest.cancelRematch();
		network.deliver();
		expect(guest.rematch).toBe("none");
		expect(host.rematch).toBe("none");
		// An answer to the withdrawn offer starts nothing.
		host.acceptRematch();
		network.deliver();
		expect(host.game).toBe(1);
		expect(guest.game).toBe(1);
	});

	it("starts one rematch when both offer at once", () => {
		const { network, host, guest } = finishedRoom();
		const games: number[] = [];
		guest.subscribe(() => games.push(guest.game));

		host.offerRematch();
		guest.offerRematch();
		network.deliver();

		expect(host.game).toBe(2);
		expect(guest.game).toBe(2);
		expect(new Set(games)).toEqual(new Set([1, 2]));
		expect(host.rematch).toBe("none");
		expect(guest.rematch).toBe("none");
		expect(viewOf(guest.view).result).toBeNull();
	});

	it("lets either side accept by offering too, once the other's offer arrived", () => {
		const { network, host, guest } = finishedRoom();
		host.offerRematch();
		network.deliver();

		guest.offerRematch();
		network.deliver();

		expect(host.game).toBe(2);
		expect(guest.game).toBe(2);
	});

	it("plays the rematch like any game", () => {
		const { network, host, guest } = finishedRoom();
		host.offerRematch();
		network.deliver();
		guest.acceptRematch();
		network.deliver();

		const seat = viewOf(host.view).toAct;
		const before = guest.sequence;
		if (seat === 0) host.move(anyMove(viewOf(host.view)));
		else guest.move(anyMove(viewOf(guest.view)));
		network.deliver();

		expect(guest.sequence).toBe(before + 1);
		expect(viewOf(guest.view).toAct).toBe(viewOf(host.view).toAct);
	});

	it("isn't offered while the game is on", () => {
		const { network, host, guest } = joinedRoom();
		host.offerRematch();
		guest.offerRematch();
		network.deliver();

		expect(host.rematch).toBe("none");
		expect(guest.rematch).toBe("none");
		expect(host.game).toBe(1);
	});

	it("sends the Guest no snapshot for a rematch's offers and answers, and one for the new game", () => {
		const snapshots: number[] = [];
		const network = createFakeNetwork({
			watch: (message, direction) => {
				const sent = message as { type?: string; game?: number };
				if (direction.to === "visitor" && sent.type === "snapshot")
					snapshots.push(sent.game ?? 0);
			},
		});
		const host = createHostSession({
			transport: network.host,
			createSeed: () => 20261212,
		});
		const guest = createGuestSession({ transport: network.visitor() });
		network.deliver();
		playToTheEnd(host, guest, network.deliver);
		snapshots.length = 0;

		host.offerRematch();
		network.deliver();
		guest.declineRematch();
		network.deliver();
		host.offerRematch();
		network.deliver();
		host.cancelRematch();
		network.deliver();
		expect(snapshots).toEqual([]);

		guest.offerRematch();
		network.deliver();
		host.acceptRematch();
		network.deliver();
		expect(snapshots).toEqual([2]);
	});

	it("waits for the new game after accepting, rather than showing Rematch again", () => {
		const { network, host, guest } = finishedRoom();
		host.offerRematch();
		network.deliver();

		guest.acceptRematch();
		expect(guest.rematch).toBe("offered");
		network.deliver();

		expect(guest.game).toBe(2);
		expect(guest.rematch).toBe("none");
	});

	it("turns an accept that crosses a cancel into an offer", () => {
		const { network, host, guest } = finishedRoom();
		host.offerRematch();
		network.deliver();

		// Both at once: the Host withdraws as the Guest accepts.
		host.cancelRematch();
		guest.acceptRematch();
		network.deliver();

		// No new game, and each side says where things stand.
		expect(host.game).toBe(1);
		expect(guest.rematch).toBe("offered");
		expect(host.rematch).toBe("received");

		host.acceptRematch();
		network.deliver();
		expect(host.game).toBe(2);
		expect(guest.game).toBe(2);
	});

	it.each(["host", "guest"] as const)(
		"tells the other side when the %s leaves the Room, and ends any offer",
		(leaver) => {
			const { network, host, guest } = finishedRoom();
			const [leaving, staying] =
				leaver === "host" ? [host, guest] : [guest, host];
			staying.offerRematch();
			network.deliver();

			leaving.leave();
			network.deliver();

			expect(staying.rematch).toBe("left");
			// No rematch with someone who left.
			staying.offerRematch();
			network.deliver();
			expect(staying.rematch).toBe("left");
			expect(staying.game).toBe(1);
		},
	);

	it.each(["host", "guest"] as const)(
		"counts the %s as gone when its connection closes on the ledger, leave or not",
		(leaver) => {
			const network = createFakeNetwork({
				// The leave is lost: only the closed connection arrives.
				lose: (message) => (message as { type?: string }).type === "leave",
			});
			const host = createHostSession({
				transport: network.host,
				createSeed: () => 20261212,
			});
			const guest = createGuestSession({ transport: network.visitor() });
			network.deliver();
			playToTheEnd(host, guest, network.deliver);

			(leaver === "host" ? host : guest).leave();
			network.deliver();

			expect((leaver === "host" ? guest : host).rematch).toBe("left");
		},
	);
});
