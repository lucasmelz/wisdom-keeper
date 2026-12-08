// Shared classes for the app shell's HTML controls.

/** A visible focus indicator for keyboard users: white outside, black inside, so it shows on dark and light backgrounds. */
export const focusRing =
	"focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:ring-3 focus-visible:ring-black";

/** The display font of the game's title and screen headings. */
export const titleFontFamily = "AguDisplay, sans-serif";

/** The amber start-menu button, for buttons and links alike. */
export const menuButton = `block text-center bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 px-6 rounded-lg transition-colors cursor-pointer ${focusRing}`;
