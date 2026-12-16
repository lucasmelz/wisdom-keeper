import type { Clock } from "../session/clock";

// The STUN and TURN servers a Room's browsers find each other through. STUN
// is enough for most pairs; the TURN relay carries the rest. The relay is
// Metered's free tier, whose servers are fetched when a Room opens: anything
// that goes wrong there leaves STUN, as if there were no relay at all.

type IceServersOptions = {
	/** Always used. */
	stun: RTCIceServer[];
	/** Where the relay's servers are asked for; without both, nowhere. */
	relay: { domain?: string; apiKey?: string };
	/** How long to wait for them, in milliseconds. */
	giveUpAfter: number;
	clock: Clock;
	/** Only tests change it. */
	fetch?: typeof globalThis.fetch;
};

/** True for a TURN server as Metered lists them: one URL, and a way in. */
const isRelay = (server: unknown): server is RTCIceServer => {
	if (typeof server !== "object" || server === null) return false;
	const { urls, username, credential } = server as Record<string, unknown>;
	return (
		typeof urls === "string" &&
		/^turns?:/.test(urls) &&
		typeof username === "string" &&
		typeof credential === "string"
	);
};

/** The servers to use, asked for at the first call and the same ever after. */
const createIceServers = ({
	stun,
	relay: { domain, apiKey },
	giveUpAfter,
	clock,
	fetch = globalThis.fetch.bind(globalThis),
}: IceServersOptions): (() => Promise<RTCIceServer[]>) => {
	const ask = async () => {
		if (!domain || !apiKey) return stun;
		const late = new AbortController();
		const timer = clock.setTimeout(() => late.abort(), giveUpAfter);
		try {
			const query = new URLSearchParams({ apiKey });
			const response = await fetch(
				`https://${domain}/api/v1/turn/credentials?${query}`,
				{ signal: late.signal },
			);
			if (!response.ok) return stun;
			const servers: unknown = await response.json();
			return Array.isArray(servers)
				? [...stun, ...servers.filter(isRelay)]
				: stun;
		} catch {
			return stun;
		} finally {
			clock.clearTimeout(timer);
		}
	};
	let asked: Promise<RTCIceServer[]> | null = null;
	return () => {
		asked ??= ask();
		return asked;
	};
};

export { createIceServers };
