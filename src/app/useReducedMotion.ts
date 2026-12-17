import { useSettings } from "./settings";
import { useMediaQuery } from "./useMediaQuery";

/**
 * True when motion should be kept to jumps and quick fades. The OS
 * `prefers-reduced-motion` decides until the player switches "Reduce motion"
 * themselves; after that, their choice wins.
 */
export const useReducedMotion = (): boolean => {
	const setting = useSettings((settings) => settings.reduceMotion);
	const system = useMediaQuery("(prefers-reduced-motion: reduce)");
	return setting ?? system;
};

/** The "Reduce motion" switch: shows the motion in effect, and sets the player's choice. */
export const useReduceMotionSwitch = () => {
	const on = useReducedMotion();
	const setReduceMotion = useSettings((settings) => settings.setReduceMotion);
	return { on, set: setReduceMotion };
};
