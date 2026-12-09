import { useCallback, useSyncExternalStore } from "react";

const mediaQuery = (query: string) =>
	typeof window !== "undefined" && typeof window.matchMedia === "function"
		? window.matchMedia(query)
		: undefined;

/** True while the CSS media query matches; false where it can't be asked. */
export const useMediaQuery = (query: string): boolean => {
	const subscribe = useCallback(
		(onChange: () => void) => {
			const media = mediaQuery(query);
			media?.addEventListener("change", onChange);
			return () => media?.removeEventListener("change", onChange);
		},
		[query],
	);
	return useSyncExternalStore(
		subscribe,
		() => mediaQuery(query)?.matches ?? false,
		() => false,
	);
};
