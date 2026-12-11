/**
 * A colour token from ./theme.css, such as "accent", read at run time for
 * the 3D scenes, which can't use CSS classes. Empty where styles aren't
 * loaded.
 */
export const themeColor = (token: string): string =>
	typeof document === "undefined"
		? ""
		: getComputedStyle(document.documentElement)
				.getPropertyValue(`--color-${token}`)
				.trim();
