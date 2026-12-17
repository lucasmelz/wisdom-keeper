import "@fontsource-variable/dm-sans";
import "@fontsource-variable/source-serif-4";
import { focusRing } from "../app/styles";

// The look Versus mode and the Gallery share: a near-black ground, warm
// off-white text and a single yellow accent. The colours and fonts are tokens
// in ./theme.css; this module holds the controls and icons built from them.
// Kept light (no blur, no heavy shadows) so phones scroll the Gallery grid
// smoothly over its 3D canvas. Importing it loads the two fonts; the start
// menu doesn't import it, so the first screen loads without them.

/** UI text. */
export const uiFont = "font-ui";
/** Headings, Card titles and scores. */
export const serifFont = "font-heading";

/** A dark pill-shaped control, for buttons and links alike. */
export const pill = `inline-flex items-center justify-center gap-2 min-h-11 rounded-full border border-coal-550 bg-coal-850 hover:bg-coal-700 px-4 text-[15px] font-medium text-ink-50 cursor-pointer ${focusRing}`;

/** A round 44px icon button. */
export const roundButton = `inline-flex items-center justify-center size-11 shrink-0 rounded-full border border-coal-600 bg-coal-900 hover:bg-coal-700 text-ink-50 cursor-pointer ${focusRing}`;

/** Small yellow capitals above a heading or list. */
export const eyebrow =
	"text-xs uppercase tracking-[0.13em] font-medium text-accent";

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
export const GearIcon = () => (
	<svg
		width={16}
		height={16}
		viewBox="0 0 16 16"
		aria-hidden="true"
		fill="none"
		stroke="currentColor"
		strokeWidth={1.5}
		strokeLinecap="round"
	>
		<circle cx="8" cy="8" r="2.2" />
		<path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" />
	</svg>
);
export const GlobeIcon = () => (
	<svg
		width={16}
		height={16}
		viewBox="0 0 16 16"
		aria-hidden="true"
		fill="none"
		stroke="currentColor"
		strokeWidth={1.4}
	>
		<circle cx="8" cy="8" r="6.2" />
		<path d="M1.8 8h12.4M8 1.8c2 2 2 10.4 0 12.4M8 1.8c-2 2-2 10.4 0 12.4" />
	</svg>
);
export const ChevronDownIcon = () => (
	<svg
		width={12}
		height={12}
		viewBox="0 0 12 12"
		aria-hidden="true"
		fill="none"
		stroke="currentColor"
		strokeWidth={1.5}
		strokeLinecap="round"
		strokeLinejoin="round"
	>
		<path d="M3 4.5l3 3 3-3" />
	</svg>
);
