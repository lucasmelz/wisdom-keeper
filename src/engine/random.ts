// A small seeded random number generator (mulberry32) whose whole state is
// one number, so it can live inside the serializable game state.

/** The generator's state: an unsigned 32-bit integer. */
type RngState = number;

/**
 * A generator state from a seed: a whole number from 0 to 2^32 − 1, such as
 * one from `crypto.getRandomValues`. Any other number throws a RangeError,
 * since cutting it down would let different seeds deal the same game.
 */
const seedRng = (seed: number): RngState => {
	if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
		throw new RangeError(
			`A seed must be a whole number from 0 to 2^32 - 1, not ${seed}`,
		);
	return seed;
};

/** The next number in [0, 1) and the state after it. */
const nextRandom = (rng: RngState): [number, RngState] => {
	const next = (rng + 0x6d2b79f5) >>> 0;
	let t = next;
	t = Math.imul(t ^ (t >>> 15), t | 1);
	t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
	return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
};

/** A shuffled copy of the list (Fisher–Yates) and the state after it. */
const shuffle = <T>(items: readonly T[], rng: RngState): [T[], RngState] => {
	const result = [...items];
	let state = rng;
	for (let i = result.length - 1; i > 0; i--) {
		const [r, next] = nextRandom(state);
		state = next;
		const j = Math.floor(r * (i + 1));
		[result[i], result[j]] = [result[j] as T, result[i] as T];
	}
	return [result, state];
};

export { nextRandom, seedRng, shuffle };
export type { RngState };
