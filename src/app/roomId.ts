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
