import { useSettings } from "./settings";
import { useMediaQuery } from "./useMediaQuery";

/**
 * True when motion should be kept to jumps and quick fades: the OS asks for
 * reduced motion, or the player switched on "Reduce Motion".
 */
export const useReducedMotion = (): boolean => {
	const setting = useSettings((settings) => settings.reduceMotion);
	const system = useMediaQuery("(prefers-reduced-motion: reduce)");
	return setting || system;
};
