// A Room's id, and which Room this browser hosts. Kept apart from the Room's
// own code (and PeerJS) so the start menu and setup can open a Room cheaply.

/**
 * The Room this browser hosts, and the private token that proves to the
 * signalling server that its id is this browser's. The token never leaves
 * for anywhere else: with it, anyone could take the Room over.
 */
type HostedRoom = { id: string; peerToken: string };

/** Where this browser keeps the Room it hosts. */
const hostedRoomKey = "wisdom-keeper-hosted-room";

/** Random bytes nobody can guess, in hexadecimal. */
const randomHex = (bytes: number): string =>
	Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");

/**
 * A new, hard-to-guess Room id, `wisdomkeeper-<random>`. It becomes the
 * Host's peer id, so the Room's link is the invite.
 */
export const newRoomId = (): string => `wisdomkeeper-${randomHex(8)}`;

/** The Room with this id as its Host's browser keeps it, or `null`. */
const hostedRoom = (id: string): HostedRoom | null => {
	try {
		const kept = JSON.parse(
			localStorage.getItem(hostedRoomKey) ?? "null",
		) as HostedRoom | null;
		return kept?.id === id ? kept : null;
	} catch {
		return null;
	}
};

/**
 * Opens a new Room hosted by this browser, and returns its id. Whoever opens
 * `#/room/:id` later asks `hostsRoom` to learn whether they are its Host.
 */
export const hostNewRoom = (): string => {
	const room: HostedRoom = { id: newRoomId(), peerToken: randomHex(16) };
	try {
		localStorage.setItem(hostedRoomKey, JSON.stringify(room));
	} catch {
		// Storage may be off: then no tab can tell it hosts this Room, and the
		// page opens it as a Guest would.
	}
	return room.id;
};

/** True when this browser opened the Room with this id. */
export const hostsRoom = (id: string): boolean => hostedRoom(id) !== null;

/** The token this browser proves the Room's id with, if it hosts the Room. */
export const hostPeerToken = (id: string): string | undefined =>
	hostedRoom(id)?.peerToken;

/** Forgets the Room this browser hosts, once its Host closes it. */
export const forgetHostedRoom = (id: string) => {
	if (hostsRoom(id)) localStorage.removeItem(hostedRoomKey);
};
