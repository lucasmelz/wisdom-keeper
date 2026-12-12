import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Seat, createGame, defaultRules } from "../engine";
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
