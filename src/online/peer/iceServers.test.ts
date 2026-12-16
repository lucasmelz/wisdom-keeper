import { describe, expect, it, vi } from "vitest";
import { createFakeClock } from "../session/fakeClock";
import { createIceServers } from "./iceServers";

// Which STUN and TURN servers a Room uses, whatever Metered answers. The
// Room must open without the relay whenever it can't be had.

const stun = [{ urls: "stun:stun.example.com" }];
const relay = { domain: "our-app.metered.live", apiKey: "key & more" };

/** What Metered's "get credential" endpoint answers, as its docs show it. */
const answer = [
	{ urls: "stun:relay.metered.ca:80" },
	{
		urls: "turn:relay.metered.ca:80",
		username: "someone",
		credential: "secret",
	},
	{
		urls: "turn:relay.metered.ca:443?transport=tcp",
		username: "someone",
		credential: "secret",
	},
];

const setUp = (
	fetch: typeof globalThis.fetch,
	options: { domain?: string; apiKey?: string } = relay,
) => {
	const clock = createFakeClock();
	const servers = createIceServers({
		stun,
		relay: options,
		giveUpAfter: 5_000,
		clock,
		fetch,
	});
	return { clock, servers };
};

describe("the servers a Room connects through", () => {
	it("adds Metered's TURN relay to our STUN servers when the key is set", async () => {
		const fetch = vi.fn<typeof globalThis.fetch>(async () =>
			Response.json(answer),
		);
		const { servers } = setUp(fetch);

		// Our own STUN servers already do the job of Metered's.
		expect(await servers()).toEqual([...stun, answer[1], answer[2]]);
		expect(String(fetch.mock.calls[0]?.[0])).toBe(
			"https://our-app.metered.live/api/v1/turn/credentials?apiKey=key+%26+more",
		);
	});

	it.each([
		["no key", { domain: relay.domain, apiKey: undefined }],
		["an empty key", { domain: relay.domain, apiKey: "" }],
		["no domain", { domain: "", apiKey: relay.apiKey }],
	])("uses STUN only, and asks nobody, with %s", async (_, options) => {
		const fetch = vi.fn<typeof globalThis.fetch>();
		const { servers } = setUp(fetch, options);

		expect(await servers()).toEqual(stun);
		expect(fetch).not.toHaveBeenCalled();
	});

	it.each<[string, typeof globalThis.fetch]>([
		["can't be reached", () => Promise.reject(new TypeError("offline"))],
		[
			"turns the key down",
			async () => Response.json({ error: "Invalid API Key" }, { status: 401 }),
		],
		["answers with something else", async () => Response.json({ hello: 1 })],
		["answers with no JSON at all", async () => new Response("<html>")],
		["has no relay to offer", async () => Response.json([null, answer[0]])],
	])("falls back to STUN only when Metered %s", async (_, fetch) => {
		const { servers } = setUp(fetch);
		expect(await servers()).toEqual(stun);
	});

	it("falls back to STUN only when Metered takes too long", async () => {
		const fetch: typeof globalThis.fetch = (_, init) =>
			new Promise((_resolve, reject) =>
				init?.signal?.addEventListener("abort", () =>
					reject(new Error("aborted")),
				),
			);
		const { clock, servers } = setUp(fetch);
		const asked = servers();

		clock.advance(5_000);

		expect(await asked).toEqual(stun);
	});

	it("asks once, however often the Room connects", async () => {
		const fetch = vi.fn<typeof globalThis.fetch>(async () =>
			Response.json(answer),
		);
		const { servers } = setUp(fetch);
		await servers();
		await servers();
		expect(fetch).toHaveBeenCalledTimes(1);
	});
});
