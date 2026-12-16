import { describe, expect, it } from "vitest";
import {
	anyMove,
	createTestRoom,
	memoryKeep,
	playUntil,
	repeatUntil,
	viewOf,
} from "../testRoom";
import { createFakeNetwork } from "./fakeNetwork";
import type { HostedGame } from "./hostSession";
import { protocolVersion } from "./protocol";

// How a Room's sessions take a slow, broken or absent network. Every timeout
// runs on a clock the tests advance by hand. The times are the ones the
// ticket set (#40), written out rather than read from the config.

const second = 1_000;
const minute = 60 * second;

/**
 * A Room in the middle of its game, with points on the table, and what each
 * side's browser keeps of it.
 */
const playedRoom = (network = createFakeNetwork()) => {
	const room = createTestRoom(network);
	const hostKeep = memoryKeep<HostedGame>();
	const guestKeep = memoryKeep<string>();
	const guestTransport = network.visitor();
	const host = room.openHost({ keep: hostKeep });
	network.deliver();
	const guest = room.openGuest({ keep: guestKeep, transport: guestTransport });
	network.deliver();
	playUntil(host, guest, network.deliver, () => {
		const { scores } = viewOf(host.view);
		return scores[0] > 0 && scores[1] > 0;
	});
	return {
		...room,
		host,
		guest,
		hostKeep,
		guestKeep,
		guestTransport,
		/** The Host's page again, after a refresh. */
		resumeHost: () =>
			room.openHost({ keep: hostKeep, transport: network.hostPage() }),
		/** Plays the rest of the game. */
		playOn: (by = host) => playUntil(by, guest, network.deliver),
	};
};

describe("reaching the signalling server", () => {
	it.each(["host", "guest"] as const)(
		"says it is still trying at 10 s, and gives up at 60 s (%s)",
		(side) => {
			const room = createTestRoom();
			room.network.signalling = "silent";
			const session = side === "host" ? room.openHost() : room.openGuest();
			room.network.deliver();
			expect(session.status).toBe("connecting");

			room.pass(10 * second - 1);
			expect(session.stillTrying).toBe(false);
			room.pass(1);
			expect(session.stillTrying).toBe(true);

			room.pass(50 * second - 1);
			expect(session.status).toBe("connecting");
			room.pass(1);
			expect(session.status).toBe("couldNotConnect");
			expect(session.unreached).toBe("server");
		},
	);

	it.each(["host", "guest"] as const)(
		"tries again when the server turns it away (%s)",
		(side) => {
			const room = createTestRoom();
			room.network.signalling = "refuses";
			const session = side === "host" ? room.openHost() : room.openGuest();
			room.pass(30 * second);
			expect(session.status).toBe("connecting");

			room.network.signalling = "answers";
			room.pass(2 * second);
			expect(session.status).toBe(side === "host" ? "waiting" : "joining");
		},
	);

	it("keeps the Host's link open for as long as it takes, through a lost server", () => {
		const room = createTestRoom();
		const host = room.openHost();
		room.network.deliver();
		expect(host.status).toBe("waiting");

		room.pass(30 * minute);
		room.network.loseSignalling();
		room.pass(2 * second);
		expect(host.status).toBe("waiting");

		const guest = room.openGuest();
		room.network.deliver();
		expect(guest.status).toBe("playing");
		expect(host.status).toBe("playing");
	});
});

describe("reaching the Host", () => {
	it("says Room not found at 15 s when no Host has the link's id", () => {
		const room = createTestRoom();
		const guest = room.openGuest();
		room.network.deliver();

		room.pass(15 * second - 1);
		expect(guest.status).toBe("joining");
		room.pass(1);
		expect(guest.status).toBe("roomNotFound");
	});

	it("joins a Host that turns up before that", () => {
		const room = createTestRoom();
		const guest = room.openGuest();
		room.pass(9 * second);

		const host = room.openHost();
		room.pass(2 * second);

		expect(guest.status).toBe("playing");
		expect(host.status).toBe("playing");
		room.pass(1 * minute);
		expect(guest.status).toBe("playing");
	});

	it("says Couldn't connect at 20 s when the Host is there but the connection never opens", () => {
		const room = createTestRoom();
		room.openHost();
		room.network.blocked = true;
		const guest = room.openGuest();
		room.network.deliver();

		room.pass(20 * second - 1);
		expect(guest.status).toBe("joining");
		room.pass(1);
		expect(guest.status).toBe("couldNotConnect");
		expect(guest.unreached).toBe("opponent");
	});

	it("says Couldn't connect, not Room not found, once the Host has turned up", () => {
		const room = createTestRoom();
		const guest = room.openGuest();
		room.pass(1 * second);
		room.network.blocked = true;
		room.openHost();

		room.pass(19 * second - 1);
		expect(guest.status).toBe("joining");
		room.pass(1);
		expect(guest.status).toBe("couldNotConnect");
		expect(guest.unreached).toBe("opponent");
	});

	it("blames the server, not the friend or the link, when that is what is gone", () => {
		const room = createTestRoom();
		const guest = room.openGuest();
		// The first dial finds no Host, then this side's own network drops.
		room.pass(1 * second);
		room.network.signalling = "refuses";
		room.network.loseSignalling();

		room.pass(19 * second - 1);
		expect(guest.status).toBe("joining");
		room.pass(1);
		expect(guest.status).toBe("couldNotConnect");
		expect(guest.unreached).toBe("server");
	});

	it("lets a Guest back into the seat it got without hearing of it", () => {
		let losing = true;
		const room = createTestRoom(
			createFakeNetwork({ lose: (_, { to }) => losing && to === "visitor" }),
		);
		const host = room.openHost();
		const keep = memoryKeep<string>();
		const guest = room.openGuest({ keep });
		room.pass(20 * second);
		expect(guest.status).toBe("couldNotConnect");

		losing = false;
		const again = room.openGuest({ keep });
		room.network.deliver();
		expect(again.status).toBe("playing");
		expect(host.status).toBe("playing");
	});

	it("leaves the Room free when a Guest gave up on it", () => {
		const room = createTestRoom();
		const host = room.openHost();
		room.network.blocked = true;
		room.openGuest();
		room.pass(20 * second);
		expect(host.status).toBe("waiting");

		room.network.blocked = false;
		const guest = room.openGuest();
		room.network.deliver();
		expect(guest.status).toBe("playing");
	});
});

describe("a Guest that drops", () => {
	it("rejoins by itself with its Hand and score, and the game goes on", () => {
		const room = playedRoom();
		const before = viewOf(room.guest.view);
		expect(before.scores).not.toEqual([0, 0]);

		/** What the Guest shows on the way: its table stays up throughout. */
		const shown: unknown[] = [];
		room.guest.subscribe(() =>
			shown.push([room.guest.status, room.guest.view]),
		);
		room.network.cut();
		room.pass(2 * second);

		expect(shown).toEqual([
			["reconnecting", before],
			["playing", before],
		]);
		expect(room.guest.status).toBe("playing");
		expect(room.host.status).toBe("playing");
		expect(room.guest.view).toEqual(before);
		room.playOn();
		expect(viewOf(room.host.view).result).not.toBeNull();
		expect(room.guest.view?.result).toEqual(room.host.view?.result);
	});

	it("rejoins after a refresh with the token it kept", () => {
		const room = playedRoom();
		const before = viewOf(room.guest.view);

		room.network.vanish(room.guestTransport);
		const refreshed = room.openGuest({ keep: room.guestKeep });
		// It knows it was in this Room, so it isn't joining anew.
		expect(refreshed.status).toBe("reconnecting");
		room.network.deliver();

		expect(refreshed.status).toBe("playing");
		expect(refreshed.view).toEqual(before);
		expect(room.host.status).toBe("playing");
	});

	it("is the only one who may come back: anyone else finds the Room full", () => {
		const room = playedRoom();
		room.network.vanish(room.guestTransport);

		const stranger = room.openGuest();
		room.network.deliver();
		expect(stranger.status).toBe("roomFull");
		expect(stranger.view).toBeNull();
		expect(room.host.status).toBe("opponentReconnecting");

		const refreshed = room.openGuest({ keep: room.guestKeep });
		room.network.deliver();
		expect(refreshed.status).toBe("playing");
	});

	it("takes its seat over from its own other page", () => {
		const room = playedRoom();

		const second = room.openGuest({ keep: room.guestKeep });
		room.network.deliver();

		expect(second.status).toBe("playing");
		expect(room.guest.status).toBe("roomFull");
		expect(room.host.status).toBe("playing");
	});

	it("sees the moves it missed, and may move again if its own was lost", () => {
		let losing = false;
		const room = playedRoom(
			createFakeNetwork({ lose: (_, { to }) => losing && to === "host" }),
		);
		repeatUntil(
			() => viewOf(room.host.view).toAct === 1,
			() => {
				room.host.move(anyMove(viewOf(room.host.view)));
				room.network.deliver();
			},
		);
		losing = true;
		room.guest.move(anyMove(viewOf(room.guest.view)));
		room.network.deliver();
		expect(room.guest.pending).not.toBeNull();

		losing = false;
		room.network.cut();
		room.pass(2 * second);
		expect(room.guest.pending).toBeNull();
		const { sequence } = room.guest;
		room.guest.move(anyMove(viewOf(room.guest.view)));
		room.network.deliver();
		expect(room.guest.sequence).toBe(sequence + 1);
	});

	it("redials every 2 s for 2 min, then the Room has ended", () => {
		const room = playedRoom();
		room.network.vanish(room.network.host);
		room.network.deliver();
		expect(room.guest.status).toBe("reconnecting");

		room.pass(2 * minute - 1);
		expect(room.guest.status).toBe("reconnecting");
		room.pass(1);
		expect(room.guest.status).toBe("ended");
		expect(room.guest.endReason).toBe("opponentLost");
	});

	it("is back 2 s after the Host, even when a dial in between went nowhere", () => {
		const room = playedRoom();
		// The server passes the first dial on to a page that is gone already.
		room.network.blocked = true;
		room.network.vanish(room.network.host);
		room.network.hostPage().open({
			open: () => {},
			lost: () => {},
			accept: () => ({
				open: () => {},
				receive: () => {},
				close: () => {},
				error: () => {},
			}),
		});
		room.pass(1 * second);
		expect(room.guest.status).toBe("reconnecting");

		room.network.blocked = false;
		const host = room.resumeHost();
		room.pass(2 * second);
		expect(room.guest.status).toBe("playing");
		expect(host.status).toBe("playing");
	});

	it("takes the first of its dials to open, however slow", () => {
		const room = playedRoom();
		const opens: (() => void)[] = [];
		const transport = room.network.visitor();
		const slow = {
			...transport,
			connect: (handlers: Parameters<typeof transport.connect>[0]) =>
				transport.connect({
					...handlers,
					open: () => opens.push(handlers.open),
				}),
		};
		room.network.vanish(room.guestTransport);
		const back = room.openGuest({ keep: room.guestKeep, transport: slow });
		room.pass(5 * second);
		// Three dials by now, all still on their way.
		expect(opens).toHaveLength(3);
		expect(back.status).toBe("reconnecting");

		for (const open of opens) open();
		room.network.deliver();
		expect(back.status).toBe("playing");
		expect(room.host.status).toBe("playing");
		room.pass(30 * second);
		expect(back.status).toBe("playing");
		expect(opens).toHaveLength(3);
	});

	it("dials again when a dial goes nowhere", () => {
		const room = playedRoom();
		room.network.blocked = true;
		room.network.cut();
		room.pass(10 * second);
		expect(room.guest.status).toBe("reconnecting");

		room.network.blocked = false;
		room.pass(10 * second);
		expect(room.guest.status).toBe("playing");
		expect(room.host.status).toBe("playing");
	});

	it("reaches the signalling server again first, if that is gone too", () => {
		const room = playedRoom();
		room.network.signalling = "refuses";
		room.network.loseSignalling();
		room.network.deliver();
		// The game runs from browser to browser: it doesn't need the server.
		expect(room.guest.status).toBe("playing");
		expect(room.host.status).toBe("playing");

		room.network.cut();
		room.pass(20 * second);
		expect(room.guest.status).toBe("reconnecting");
		expect(room.host.status).toBe("reconnecting");

		room.network.signalling = "answers";
		room.pass(6 * second);
		expect(room.guest.status).toBe("playing");
		expect(room.host.status).toBe("playing");
	});
});

describe("a page that comes back into view", () => {
	it("finds out that its connection died, and rejoins", () => {
		let dead = false;
		const room = playedRoom(createFakeNetwork({ lose: () => dead }));
		dead = true;
		room.guest.wake();
		room.network.deliver();
		expect(room.guest.status).toBe("playing");

		room.pass(3 * second - 1);
		expect(room.guest.status).toBe("playing");
		dead = false;
		const statuses: string[] = [];
		room.guest.subscribe(() => statuses.push(room.guest.status));
		room.pass(1);
		expect(statuses).toContain("reconnecting");
		expect(room.guest.status).toBe("playing");
	});

	it("changes nothing when its connection is fine", () => {
		const room = playedRoom();
		const statuses = new Set<string>();
		room.guest.subscribe(() => statuses.add(room.guest.status));
		const before = room.guest.view;

		room.guest.wake();
		room.host.wake();
		room.pass(10 * second);

		expect([...statuses].filter((status) => status !== "playing")).toEqual([]);
		expect(room.guest.view).toEqual(before);
	});

	it("dials at once rather than waiting its turn", () => {
		const room = playedRoom();
		room.network.vanish(room.network.host);
		room.pass(1 * second);
		const host = room.resumeHost();
		room.network.deliver();
		expect(room.guest.status).toBe("reconnecting");

		room.guest.wake();
		room.network.deliver();
		expect(room.guest.status).toBe("playing");
		expect(host.status).toBe("playing");
	});

	it("gets its whole 2 min again, after a phone was put away", () => {
		const room = playedRoom();
		room.network.vanish(room.network.host);
		room.pass(1.5 * minute);

		room.guest.wake();
		room.pass(1.5 * minute);
		expect(room.guest.status).toBe("reconnecting");
		room.pass(0.5 * minute);
		expect(room.guest.status).toBe("ended");
	});
});

describe("a Host whose opponent drops", () => {
	/** A Room whose Guest went away without a word. */
	const guestGone = () => {
		const room = playedRoom();
		room.network.vanish(room.guestTransport);
		room.network.deliver();
		return room;
	};

	it("shows Opponent reconnecting for 5 s, then Opponent disconnected", () => {
		const { host, pass } = guestGone();
		expect(host.status).toBe("opponentReconnecting");
		pass(5 * second - 1);
		expect(host.status).toBe("opponentReconnecting");
		pass(1);
		expect(host.status).toBe("opponentDisconnected");
	});

	it("locks the table meanwhile", () => {
		const { host } = guestGone();
		const before = host.state;
		expect(() => host.move({ kind: "drawDeck" })).toThrow("isn't on");
		expect(host.state).toEqual(before);
	});

	it("keeps waiting as long as the Host likes, and carries on once the Guest is back", () => {
		const room = guestGone();
		room.pass(5 * second);
		room.host.keepWaiting();
		expect(room.host.status).toBe("opponentAwaited");

		room.pass(60 * minute);
		expect(room.host.status).toBe("opponentAwaited");
		// A lost signalling server doesn't bring the question back.
		room.network.loseSignalling();
		room.pass(10 * second);
		expect(room.host.status).toBe("opponentAwaited");

		const back = room.openGuest({ keep: room.guestKeep });
		room.network.deliver();
		expect(back.status).toBe("playing");
		expect(room.host.status).toBe("playing");
	});

	it("asks again the next time the opponent drops", () => {
		const room = guestGone();
		room.pass(5 * second);
		room.host.keepWaiting();
		const transport = room.network.visitor();
		room.openGuest({ keep: room.guestKeep, transport });
		room.network.deliver();

		room.network.vanish(transport);
		room.pass(5 * second);
		expect(room.host.status).toBe("opponentDisconnected");
	});
});

describe("a Guest that comes back with another version", () => {
	it("shows Versions differ to the Host, whatever becomes of its old connection", () => {
		const room = playedRoom();
		const refreshed = room.openGuest({
			keep: room.guestKeep,
			version: protocolVersion + 1,
		});
		room.network.deliver();
		expect(refreshed.status).toBe("versionsDiffer");
		expect(room.host.status).toBe("versionsDiffer");

		room.network.vanish(room.guestTransport);
		room.pass(10 * second);
		expect(room.host.status).toBe("versionsDiffer");
	});

	it("gives the Host its ledger back once that Guest is gone", () => {
		const room = playedRoom();
		room.playOn();
		const transport = room.network.visitor();
		room.openGuest({
			keep: room.guestKeep,
			version: protocolVersion + 1,
			transport,
		});
		room.network.deliver();
		expect(room.host.status).toBe("versionsDiffer");

		room.network.vanish(transport);
		room.network.deliver();
		expect(room.host.status).toBe("playing");
		expect(room.host.rematch).toBe("left");
	});
});

describe("a Host whose Room is opened on another of its pages", () => {
	it("hands it over, and the game goes on there", () => {
		const room = playedRoom();
		const before = viewOf(room.guest.view);

		const other = room.resumeHost();
		room.host.handOver();
		expect(room.host.status).toBe("handedOver");
		room.pass(3 * second);

		expect(other.status).toBe("playing");
		expect(room.guest.status).toBe("playing");
		expect(room.guest.view).toEqual(before);
		// The page left behind takes nothing with it when it closes.
		room.host.leave();
		room.network.deliver();
		expect(room.hostKeep.load()).not.toBeNull();
		expect(room.guest.status).toBe("playing");

		room.playOn(other);
		expect(room.guest.view?.result).toEqual(other.view?.result);
	});
});

describe("a Host that refreshes", () => {
	it("resumes the game from what it kept, Hands and scores intact", () => {
		const room = playedRoom();
		const before = {
			state: room.host.state,
			host: room.host.view,
			guest: room.guest.view,
			game: room.host.game,
		};

		room.network.vanish(room.network.host);
		const host = room.resumeHost();
		// Its own table shows at once, locked.
		expect(host.status).toBe("reconnecting");
		expect(host.view).toEqual(before.host);
		room.pass(3 * second);

		expect(host.status).toBe("playing");
		expect(room.guest.status).toBe("playing");
		expect(host.state).toEqual(before.state);
		expect(host.game).toBe(before.game);
		expect(room.guest.view).toEqual(before.guest);

		room.playOn(host);
		expect(room.guest.view?.result).toEqual(host.view?.result);
		expect(host.view?.result).not.toBeNull();
	});

	it("plays the same Deck as if it had never refreshed", () => {
		const whole = playedRoom();
		whole.playOn();

		const room = playedRoom();
		room.network.vanish(room.network.host);
		const host = room.resumeHost();
		room.pass(3 * second);
		room.playOn(host);

		expect(host.state).toEqual(whole.host.state);
	});

	it("still turns strangers away", () => {
		const room = playedRoom();
		room.network.vanish(room.network.host);
		const host = room.resumeHost();
		const stranger = room.openGuest();
		room.network.deliver();
		expect(stranger.status).toBe("roomFull");
		// The Guest it knew from before is back in its seat.
		expect(room.guest.status).toBe("playing");
		expect(host.status).toBe("playing");
	});

	it("keeps reclaiming its Room for 2 min, then the Room has ended", () => {
		const room = playedRoom();
		room.network.vanish(room.network.host);
		room.network.signalling = "refuses";
		const host = room.resumeHost();

		room.pass(2 * minute - 1);
		expect(host.status).toBe("reconnecting");
		room.pass(1);
		expect(host.status).toBe("ended");
		expect(host.endReason).toBe("roomLost");
	});

	it("waits for a friend again if the game hadn't started", () => {
		const room = createTestRoom();
		const keep = memoryKeep<HostedGame>();
		room.openHost({ keep });
		room.network.deliver();
		room.network.vanish(room.network.host);

		const host = room.openHost({ keep, transport: room.network.hostPage() });
		expect(host.status).toBe("connecting");
		room.network.deliver();
		expect(host.status).toBe("waiting");
	});
});

describe("ending a game", () => {
	it.each(["host", "guest"] as const)(
		"tells the other side when the %s leaves in the middle of it",
		(leaver) => {
			const room = playedRoom();
			const [leaving, staying] =
				leaver === "host" ? [room.host, room.guest] : [room.guest, room.host];
			leaving.leave();
			room.network.deliver();

			expect(staying.status).toBe("ended");
			expect(staying.endReason).toBe("opponentEnded");
			room.pass(5 * minute);
			expect(staying.status).toBe("ended");
		},
	);

	it.each(["host", "guest"] as const)(
		"keeps nothing of a game the %s ended, on either side",
		(leaver) => {
			const room = playedRoom();
			expect(room.hostKeep.load()).not.toBeNull();
			expect(room.guestKeep.load()).not.toBeNull();

			(leaver === "host" ? room.host : room.guest).leave();
			room.network.deliver();

			expect(room.hostKeep.load()).toBeNull();
			expect(room.guestKeep.load()).toBeNull();
		},
	);

	it("keeps the token of a Guest that gave up reconnecting, to try the link again", () => {
		const room = playedRoom();
		room.network.vanish(room.network.host);
		room.pass(2 * minute);
		expect(room.guest.status).toBe("ended");
		room.guest.leave();

		room.resumeHost();
		const again = room.openGuest({ keep: room.guestKeep });
		room.network.deliver();
		expect(again.status).toBe("playing");
	});

	it("keeps the game of a Host that couldn't reclaim its Room, to try the link again", () => {
		const room = playedRoom();
		room.network.vanish(room.network.host);
		room.network.signalling = "refuses";
		const lost = room.resumeHost();
		room.pass(2 * minute);
		expect(lost.endReason).toBe("roomLost");
		lost.leave();

		expect(room.hostKeep.load()).not.toBeNull();
	});

	it("keeps no token of a Room it never got into", () => {
		const room = createTestRoom();
		const keep = memoryKeep<string>();
		const guest = room.openGuest({ keep });
		room.pass(15 * second);
		expect(guest.status).toBe("roomNotFound");
		expect(keep.load()).toBeNull();
	});
});

describe("a drop on the ledger", () => {
	it.each(["host", "guest"] as const)(
		"shows the %s gone, then back with a rematch open again after its refresh",
		(refresher) => {
			const room = playedRoom();
			room.playOn();
			let { host, guest } = room;
			if (refresher === "host") {
				room.network.vanish(room.network.host);
				room.network.deliver();
				expect(guest.rematch).toBe("left");
				host = room.resumeHost();
			} else {
				room.network.vanish(room.guestTransport);
				room.network.deliver();
				expect(host.rematch).toBe("left");
				guest = room.openGuest({ keep: room.guestKeep });
			}
			room.pass(5 * second);

			expect(host.status).toBe("playing");
			expect(guest.status).toBe("playing");
			expect(guest.view?.result).toEqual(host.view?.result);
			expect(host.rematch).toBe("none");
			expect(guest.rematch).toBe("none");

			guest.offerRematch();
			room.network.deliver();
			host.acceptRematch();
			room.network.deliver();
			expect(guest.game).toBe(2);
			expect(host.game).toBe(2);
		},
	);

	it("offers a refreshed Host no rematch until its opponent is back", () => {
		const room = playedRoom();
		room.playOn();
		room.network.vanish(room.guestTransport);
		room.network.vanish(room.network.host);
		const host = room.resumeHost();
		room.network.deliver();
		expect(host.rematch).toBe("left");
		host.offerRematch();
		expect(host.rematch).toBe("left");

		room.openGuest({ keep: room.guestKeep });
		room.network.deliver();
		expect(host.rematch).toBe("none");
	});
});
