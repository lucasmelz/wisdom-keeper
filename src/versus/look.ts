import { focusRing } from "../app/styles";

// Versus pieces built from the shared theme tokens (src/shared/theme.css).

/**
 * A popup card over the table, on a `<dialog open>`: placed by its parent,
 * not by the browser's dialog styles.
 */
export const popup =
	"static m-0 max-w-none max-h-none flex flex-col bg-coal-900 text-ink-100 border border-coal-600 rounded-2xl px-7 py-6 shadow-2xl shadow-black/70";

/** The yellow main button: the first button of a popup. */
export const primaryButton = `inline-flex items-center justify-center h-12 px-5 rounded-full bg-accent text-on-accent text-[15px] font-bold cursor-pointer ${focusRing}`;

/** A keyboard key label, such as "P" or "Enter". */
export const keyLabel =
	"inline-flex items-center justify-center min-w-6 text-xs font-bold border border-coal-550 rounded-md px-1.5 py-0.5 text-ink-500";
