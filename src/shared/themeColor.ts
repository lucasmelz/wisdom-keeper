/** The colour tokens of ./theme.css, without their `--color-` prefix. */
type ColorToken =
	| "ground"
	| "glow-centre"
	| "glow-middle"
	| "accent"
	| "on-accent"
	| "accent-dim"
	| "opponent"
	| `ink-${50 | 100 | 200 | 300 | 400 | 500 | 600 | 700}`
	| `coal-${950 | 900 | 850 | 800 | 700 | 650 | 600 | 550}`;

const read = new Map<ColorToken, string>();

/**
 * A colour token from ./theme.css, such as "accent", read at run time for
 * the 3D scenes, which can't use CSS classes. Undefined where styles aren't
 * loaded, so a material keeps its own default colour.
 */
export const themeColor = (token: ColorToken): string | undefined => {
	const known = read.get(token);
	if (known !== undefined) return known;
	if (typeof document === "undefined") return undefined;
	const value = getComputedStyle(document.documentElement)
		.getPropertyValue(`--color-${token}`)
		.trim();
	if (value === "") return undefined;
	read.set(token, value);
	return value;
};
