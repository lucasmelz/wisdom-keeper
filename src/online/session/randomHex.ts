/** Random bytes nobody can guess, in hexadecimal: an id or a secret token. */
const randomHex = (bytes: number): string =>
	Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");

export { randomHex };
