/**
 * Where a session keeps one thing across a refresh of its page. The app keeps
 * it in `localStorage`.
 */
type Keep<Kept> = {
	/** What was kept, or `null` when there is nothing, or nothing readable. */
	load: () => Kept | null;
	save: (value: Kept) => void;
	forget: () => void;
};

export type { Keep };
