import { focusRing } from "../app/styles";

// The Gallery's look: a near-black ground, warm off-white text and a single
// yellow accent. Kept light (no blur, no heavy shadows) so phones scroll the
// grid smoothly over its 3D canvas.

/** UI text. */
export const uiFont = "font-['DM_Sans_Variable',system-ui,sans-serif]";
/** Headings and Card titles. */
export const serifFont = "font-['Source_Serif_4_Variable',Georgia,serif]";

/** A dark pill-shaped control, for buttons and links alike. */
export const pill = `inline-flex items-center justify-center gap-2 min-h-11 rounded-full border border-[#3a3a3a] bg-[#1a1a1a] hover:bg-[#262626] px-4 text-[15px] font-medium text-[#f4f1ea] cursor-pointer ${focusRing}`;

/** A round 44px icon button. */
export const roundButton = `inline-flex items-center justify-center size-11 shrink-0 rounded-full border border-[#333] bg-[#161616] hover:bg-[#262626] text-[#f4f1ea] cursor-pointer ${focusRing}`;

/** Small yellow capitals above a heading or list. */
export const eyebrow =
	"text-xs uppercase tracking-[0.13em] font-medium text-[#f2cf4a]";

const Icon = ({ size, d }: { size: number; d: string }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 16 16"
		aria-hidden="true"
		fill="none"
		stroke="currentColor"
		strokeWidth={1.6}
		strokeLinecap="round"
		strokeLinejoin="round"
	>
		<path d={d} />
	</svg>
);

export const HouseIcon = () => (
	<Icon size={16} d="M2 7.5L8 2l6 5.5M4 6.5V14h3v-4h2v4h3V6.5" />
);
export const CloseIcon = () => <Icon size={14} d="M3 3l10 10M13 3L3 13" />;
export const LinkIcon = () => (
	<Icon
		size={14}
		d="M7 9a3 3 0 0 0 4 0l2-2a3 3 0 0 0-4-4l-1 1M9 7a3 3 0 0 0-4 0L3 9a3 3 0 0 0 4 4l1-1"
	/>
);
export const ShareIcon = () => (
	<Icon size={16} d="M8 10V2M5 5l3-3 3 3M3 9v4h10V9" />
);
export const PreviousIcon = () => <Icon size={16} d="M10.5 3L5.5 8l5 5" />;
export const NextIcon = () => <Icon size={16} d="M5.5 3l5 5-5 5" />;
