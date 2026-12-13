import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type Move,
	type Seat,
	chooseComputerMove,
	computerRng,
	createGame,
	defaultRules,
} from "../engine";
import type { TableGame } from "../versus/tableGame";
import { createFakeRoomNetwork } from "./fakeRoomNetwork";
import { type Room, type RoomOptions, createRoom } from "./room";

// A Room as each browser's page drives it: reaching the network, then the
// Host's or Guest's session, then the table once the game starts. Two Rooms
// share one in-memory network; nothing reaches the other side until
// `network.deliver()`.

/** The first seed whose game starts with this side: 0 is the Host. */
const seedWhereFirst = (seat: Seat) => {
	for (let seed = 1; ; seed++) {
		if (createGame(seed, defaultRules).firstSeat === seat) return seed;
	}
};

const roomId = "wisdomkeeper-0123456789abcdef";
const take = 450;

let rooms: Room[] = [];
const open = (options: Omit<RoomOptions, "roomId" | "playSound">) => {
	const room = createRoom({ roomId, playSound: () => {}, ...options });
	rooms.push(room);
	return room;
};

/** Lets the network's promises settle, then delivers every message. */
const settle = async (network: ReturnType<typeof createFakeRoomNetwork>) => {
	await vi.advanceTimersByTimeAsync(0);
	network.deliver();
	await vi.advanceTimersByTimeAsync(0);
};

/** A Room whose Guest has joined, with the game dealt so `first` starts. */
const startedRoom = async (first: Seat) => {
	const network = createFakeRoomNetwork();
	const seed = seedWhereFirst(first);
	const host = open({
		role: "host",
		network: network.browser(),
		createSeed: () => seed,
		take,
	});
	await settle(network);
	const guest = open({ role: "guest", network: network.browser(), take });
	await settle(network);
	return { network, host, guest };
};

/** The table of a Room whose game is on, or a failed test. */
const tableOf = (room: Room): TableGame => {
	const table = room.store.getState().table;
	if (!table) throw new Error("The game isn't on");
	return table.getState();
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
	for (const room of rooms) room.close();
	rooms = [];
	vi.useRealTimers();
});

describe("opening a Room", () => {
	it("connects, then waits for a friend with the link", async () => {
		const network = createFakeRoomNetwork();
		const host = open({ role: "host", network: network.browser() });
		expect(host.store.getState().phase).toBe("connecting");

		await settle(network);

		expect(host.store.getState().phase).toBe("waiting");
		expect(host.store.getState().table).toBeNull();
	});

	it("starts the game on both sides once the Guest opens the link", async () => {
		const network = createFakeRoomNetwork();
		const host = open({ role: "host", network: network.browser() });
		await settle(network);

		const guest = open({ role: "guest", network: network.browser() });
		expect(guest.store.getState().phase).toBe("connecting");
		await vi.advanceTimersByTimeAsync(0);
		expect(guest.store.getState().phase).toBe("joining");
		network.deliver();

		expect(host.store.getState().phase).toBe("playing");
		expect(guest.store.getState().phase).toBe("playing");
		expect(tableOf(host).view.seat).toBe(0);
		expect(tableOf(guest).view.seat).toBe(1);
		expect(tableOf(guest).view.toAct).toBe(tableOf(host).view.toAct);
	});

	it("tells a third browser the Room is full", async () => {
		const { network } = await startedRoom(0);

		const third = open({ role: "guest", network: network.browser() });
		await settle(network);

		expect(third.store.getState().phase).toBe("roomFull");
		expect(third.store.getState().table).toBeNull();
	});

	it("shows Versions differ on both sides when the protocols don't match", async () => {
		const network = createFakeRoomNetwork();
		const host = open({ role: "host", network: network.browser() });
		await settle(network);

		const guest = open({
			role: "guest",
			network: network.browser(),
			version: 0,
		});
		await settle(network);

		expect(host.store.getState().phase).toBe("versionsDiffer");
		expect(guest.store.getState().phase).toBe("versionsDiffer");
		expect(host.store.getState().table).toBeNull();
	});

	it("leaves the network when the page closes the Room", async () => {
		const network = createFakeRoomNetwork();
		const host = open({ role: "host", network: network.browser() });
		await settle(network);

		host.close();
		const guest = open({ role: "guest", network: network.browser() });
		await settle(network);

		expect(guest.store.getState().phase).toBe("joining");
	});
});

describe("playing in a Room", () => {
	it("shows the Guest's move as pending until the Host confirms it", async () => {
		const { network, guest } = await startedRoom(1);
		const before = tableOf(guest).view;

		tableOf(guest).drawDeck();

		expect(tableOf(guest).pending).toBe(true);
		expect(tableOf(guest).view).toBe(before);
		// The table is locked meanwhile: no second move is sent.
		expect(tableOf(guest).pressKey("d")).toBe(false);

		network.deliver();

		expect(tableOf(guest).pending).toBe(false);
		expect(tableOf(guest).view.hand).toHaveLength(before.hand.length + 1);
		expect(tableOf(guest).view.step).toBe("play");
	});

	it("keeps the Guest's lifted Card lifted while its play is pending", async () => {
		const { network, guest } = await startedRoom(1);
		tableOf(guest).drawDeck();
		network.deliver();
		const card = tableOf(guest).view.hand[0] as string;

		tableOf(guest).tapHand(card);
		tableOf(guest).tapArea();

		expect(tableOf(guest).pending).toBe(true);
		expect(tableOf(guest).selected).toBe(card);

		network.deliver();

		expect(tableOf(guest).view.areas[1]).toContain(card);
		expect(tableOf(guest).selected).toBeNull();
	});

	it("plays the Host's moves at once on the Host's own table", async () => {
		const { host } = await startedRoom(0);
		const before = tableOf(host).view;

		tableOf(host).drawDeck();

		expect(tableOf(host).pending).toBe(false);
		expect(tableOf(host).view.hand).toHaveLength(before.hand.length + 1);
	});

	it("shows the Guest the Card the Host takes from the Agora before it moves", async () => {
		const { network, host, guest } = await startedRoom(0);
		const card = tableOf(host).view.agora[1];

		tableOf(host).drawAgora(1);
		network.deliver();

		// It glows first, like the Computer's, and the table waits.
		expect(tableOf(guest).opponent).toEqual({ busy: true, takes: 1 });
		expect(tableOf(guest).view.agora[1]).toBe(card);

		await vi.advanceTimersByTimeAsync(take);

		expect(tableOf(guest).opponent).toEqual({ busy: false, takes: null });
		expect(tableOf(guest).view.opponentHandSize).toBe(
			tableOf(host).view.hand.length,
		);
		expect(tableOf(guest).view.agora[1]).not.toBe(card);
	});

	it("never shows the Guest which Card the Host drew from the Deck", async () => {
		const { network, host, guest } = await startedRoom(0);

		tableOf(host).drawDeck();
		network.deliver();

		const [draw] = tableOf(guest).events;
		expect(draw).toMatchObject({ kind: "draw", seat: 0, card: null });
	});
});

describe("after the game, on the ledger", () => {
	/** Makes a move on a table, as a player would tap it. */
	const play = (table: TableGame, move: Move) => {
		switch (move.kind) {
			case "drawDeck":
				return table.drawDeck();
			case "drawAgora":
				return table.drawAgora(move.slot);
			case "playNothing":
				return table.playNothing();
			case "play":
				table.tapHand(move.card);
				return table.tapArea();
			case "discard":
				table.tapHand(move.card);
				return table.tapHand(move.card);
		}
	};

	/** Two Rooms whose game both played to the end, as the Computer would. */
	const finishedRooms = async () => {
		const network = createFakeRoomNetwork();
		const host = open({
			role: "host",
			network: network.browser(),
			createSeed: () => 20261212,
			take: 0,
		});
		await settle(network);
		const guest = open({ role: "guest", network: network.browser(), take: 0 });
		await settle(network);
		const rngs = [computerRng(3, 0), computerRng(3, 1)];
		for (let moves = 0; tableOf(host).view.result === null; moves++) {
			if (moves > 500) throw new Error("Still going after 500 moves");
			const seat = tableOf(host).view.toAct;
			const room = seat === 0 ? host : guest;
			const choice = chooseComputerMove(
				tableOf(room).view,
				"normal",
				rngs[seat] as number,
			);
			rngs[seat] = choice.rng;
			play(tableOf(room), choice.move);
			network.deliver();
			// Combinations formed show for a while before the next move.
			await vi.advanceTimersByTimeAsync(5_000);
		}
		return { network, host, guest };
	};

	it("deals a rematch on a new table on both sides once it is accepted", async () => {
		const { network, host, guest } = await finishedRooms();
		const oldHostTable = host.store.getState().table;
		const oldGuestTable = guest.store.getState().table;
		expect(host.store.getState().game).toBe(1);

		guest.rematch("offer");
		expect(guest.store.getState().rematch).toBe("offered");
		network.deliver();
		expect(host.store.getState().rematch).toBe("received");
		host.rematch("accept");
		network.deliver();

		for (const room of [host, guest]) {
			expect(room.store.getState().game).toBe(2);
			expect(room.store.getState().rematch).toBe("none");
			expect(tableOf(room).view.result).toBeNull();
		}
		expect(host.store.getState().table).not.toBe(oldHostTable);
		expect(guest.store.getState().table).not.toBe(oldGuestTable);
		// The finished game's tables hear nothing of the new one.
		expect(oldGuestTable?.getState().view.result).not.toBeNull();

		// And the new game plays.
		const seat = tableOf(host).view.toAct;
		const mover = seat === 0 ? host : guest;
		tableOf(mover).drawDeck();
		network.deliver();
		expect(tableOf(host).view.step).toBe("play");
		expect(tableOf(guest).view.step).toBe("play");
	});

	it.each(["host", "guest"] as const)(
		"tells the other side when the %s closes its Room",
		async (leaver) => {
			const { network, host, guest } = await finishedRooms();

			(leaver === "host" ? host : guest).close();
			network.deliver();

			const staying = leaver === "host" ? guest : host;
			expect(staying.store.getState().rematch).toBe("left");
		},
	);
});
