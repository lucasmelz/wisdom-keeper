import type { HostedGame } from "./session/hostSession";
import type { Keep } from "./session/keep";

// What a Room leaves in this browser's `localStorage`, so a refresh resumes
// it: the Host's whole game, or the Guest's token. One of each, for the last
// Room this browser played in.

const hostedGameKey = "wisdom-keeper-hosted-game";
const guestTokenKey = "wisdom-keeper-guest-token";

/**
 * Bump this whenever what is kept changes shape (the engine's `GameState`
 * included): a game kept by an older version is then left alone.
 */
const keptVersion = 1;

/** Keeps one value for one Room. With storage off, it keeps nothing. */
const createRoomKeep = <Kept>(key: string, roomId: string): Keep<Kept> => {
	const load = (): Kept | null => {
		try {
			const kept = JSON.parse(localStorage.getItem(key) ?? "null");
			return kept?.version === keptVersion && kept.roomId === roomId
				? (kept.value as Kept)
				: null;
		} catch {
			return null;
		}
	};
	return {
		load,
		save: (value) => {
			try {
				localStorage.setItem(
					key,
					JSON.stringify({ version: keptVersion, roomId, value }),
				);
			} catch {
				// Storage is off or full: the game goes on, but not past a refresh.
			}
		},
		forget: () => {
			// Another Room may have taken the place since.
			if (load() !== null) localStorage.removeItem(key);
		},
	};
};

const keepHostedGame = (roomId: string) =>
	createRoomKeep<HostedGame>(hostedGameKey, roomId);
const keepGuestToken = (roomId: string) =>
	createRoomKeep<string>(guestTokenKey, roomId);

export { keepGuestToken, keepHostedGame };
