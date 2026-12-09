import { useSyncExternalStore } from "react";
import { useSettings } from "./settings";

const query = "(prefers-reduced-motion: reduce)";

const mediaQuery = () =>
	typeof window !== "undefined" && typeof window.matchMedia === "function"
		? window.matchMedia(query)
		: undefined;

const subscribe = (onChange: () => void) => {
	const media = mediaQuery();
	media?.addEventListener("change", onChange);
	return () => media?.removeEventListener("change", onChange);
};

const systemPrefersReducedMotion = () => mediaQuery()?.matches ?? false;

/**
 * True when motion should be kept to jumps and quick fades: the OS asks for
 * reduced motion, or the player switched on "Reduce Motion".
 */
export const useReducedMotion = (): boolean => {
	const setting = useSettings((settings) => settings.reduceMotion);
	const system = useSyncExternalStore(
		subscribe,
		systemPrefersReducedMotion,
		() => false,
	);
	return setting || system;
};
