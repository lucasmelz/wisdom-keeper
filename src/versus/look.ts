import type { CSSProperties } from "react";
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

/** The bar's chip that says what the table waits for, in the opponent's blue. */
export const statusChip =
	"flex items-center gap-2 whitespace-nowrap text-sm font-medium px-4 py-[7px] rounded-full bg-opponent/10 text-opponent border border-opponent/30";

/** A keyboard key label, such as "P" or "Enter". */
export const keyLabel =
	"inline-flex items-center justify-center min-w-6 text-xs font-bold border border-coal-550 rounded-md px-1.5 py-0.5 text-ink-500";

/**
 * The warm glow behind the table, setup and ledger, from its centre (this
 * far down the page) out to the ground.
 */
export const warmGlow = (centreY = "55%"): CSSProperties => ({
	background: `radial-gradient(ellipse 70% 60% at 50% ${centreY}, var(--color-glow-centre) 0%, var(--color-glow-middle) 55%, var(--color-ground) 85%)`,
});

/** The yellow "+n" badge on a Hand Card that would score if played. */
export const pointsBadge =
	"inline-flex items-center justify-center min-w-8.5 h-8.5 px-2 rounded-full bg-accent text-on-accent text-[15px] font-bold shadow-md shadow-black/50";

/** The gold "+n" that floats up beside a Combination as it forms. */
export const floatingPoints =
	"block pr-2.5 font-heading text-4xl font-semibold text-accent [text-shadow:0_0_18px_color-mix(in_srgb,var(--color-accent)_60%,transparent)]";
