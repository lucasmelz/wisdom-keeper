// A Room's id, and which Room this browser hosts. Kept apart from the Room's
// own code (and PeerJS) so the start menu and setup can open a Room cheaply.

/** Where this browser keeps the id of the Room it hosts. */
const hostedRoomKey = "wisdom-keeper-hosted-room";

/**
 * A new, hard-to-guess Room id, `wisdomkeeper-<random>`. It becomes the
 * Host's peer id, so the Room's link is the invite.
 */
export const newRoomId = (): string => {
	const bytes = crypto.getRandomValues(new Uint8Array(8));
	const random = Array.from(bytes, (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
	return `wisdomkeeper-${random}`;
};

/**
 * Opens a new Room hosted by this browser, and returns its id. Whoever opens
 * `#/room/:id` later asks `hostsRoom` to learn whether they are its Host.
 */
export const hostNewRoom = (): string => {
	const id = newRoomId();
	try {
		localStorage.setItem(hostedRoomKey, id);
	} catch {
		// Storage may be off: then no tab can tell it hosts this Room, and the
		// page opens it as a Guest would.
	}
	return id;
};

/** True when this browser opened the Room with this id. */
export const hostsRoom = (id: string): boolean => {
	try {
		return localStorage.getItem(hostedRoomKey) === id;
	} catch {
		return false;
	}
};

/** Forgets the Room this browser hosts, once its Host closes it. */
export const forgetHostedRoom = (id: string) => {
	try {
		if (localStorage.getItem(hostedRoomKey) === id)
			localStorage.removeItem(hostedRoomKey);
	} catch {
		// Nothing was kept.
	}
};
