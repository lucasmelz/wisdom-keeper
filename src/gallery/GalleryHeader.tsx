import { Link } from "react-router";
import { shellStrings } from "../app/strings";
import { focusRing, titleFontFamily } from "../app/styles";
import { type CardKind, type Language, cardTexts } from "../cards";
import { HouseIcon, pill } from "../shared/look";
import { type GalleryFilter, kindCounts, schools } from "./browse";
import { schoolColour } from "./schoolColours";
import { galleryStrings } from "./strings";

const kinds: readonly (CardKind | "all")[] = [
	"all",
	"philosopher",
	"school",
	"idea",
];

const segment = (selected: boolean) =>
	`min-h-11 rounded-full px-2 md:px-4 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${focusRing} ${
		selected ? "bg-accent text-on-accent" : "text-ink-200 hover:bg-coal-700"
	}`;

const chip = (selected: boolean) =>
	`shrink-0 inline-flex items-center gap-2 min-h-11 rounded-full border px-3.5 text-[13px] md:text-sm font-medium whitespace-nowrap cursor-pointer ${focusRing} ${
		selected
			? "bg-ink-50 border-ink-50 text-on-accent"
			: "bg-coal-900 border-coal-650 text-ink-200 hover:bg-coal-800"
	}`;

/**
 * The Gallery's title bar and filters: a Card type toggle with counts and a
 * chip per School. Both filters apply at once.
 */
export const GalleryHeader = ({
	filter,
	onFilter,
	shown,
	language,
}: {
	filter: GalleryFilter;
	onFilter: (filter: GalleryFilter) => void;
	/** How many Cards the filters show. */
	shown: number;
	language: Language;
}) => {
	const strings = galleryStrings[language];
	const shell = shellStrings[language];
	const texts = cardTexts[language];

	return (
		<header className="shrink-0 border-b border-coal-800">
			<div className="flex flex-wrap items-center gap-3 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-8 px-4 md:px-10 pt-4 pb-3 md:py-4">
				<h1
					className="text-xl md:text-[30px] tracking-wide text-ink-50 whitespace-nowrap"
					style={{ fontFamily: titleFontFamily }}
				>
					Wisdom Keeper<span className="sr-only"> · {shell.gallery}</span>
				</h1>
				<fieldset className="order-last md:order-none w-full md:w-auto min-w-0 grid grid-cols-4 md:flex gap-0.5 rounded-full border border-coal-650 bg-coal-850 p-[3px] md:p-1">
					<legend className="sr-only">{strings.typeFilter}</legend>
					{kinds.map((kind) => (
						<button
							key={kind}
							type="button"
							aria-pressed={filter.kind === kind}
							onClick={() => onFilter({ ...filter, kind })}
							className={segment(filter.kind === kind)}
						>
							{kind === "all" ? strings.all : strings.kindsPlural[kind]}
							<span className="hidden md:inline ml-1.5 font-normal opacity-60">
								{kindCounts[kind]}
							</span>
						</button>
					))}
				</fieldset>
				<Link
					to="/"
					className={`${pill} ml-auto md:ml-0 md:justify-self-end shrink-0`}
				>
					<HouseIcon />
					{shell.mainMenu}
				</Link>
			</div>
			<div className="flex items-center gap-2.5 md:px-10 pb-3 md:py-3.5 md:border-t md:border-coal-850 md:bg-coal-950">
				<p
					aria-hidden
					className="hidden md:block mr-1.5 text-xs uppercase tracking-[0.13em] text-ink-600"
				>
					{strings.schoolsFilter}
				</p>
				<fieldset className="min-w-0 flex gap-2 md:flex-wrap overflow-x-auto px-4 md:px-0 py-0.5 [scrollbar-width:none]">
					<legend className="sr-only">{strings.schoolsFilter}</legend>
					{(["all", ...schools] as const).map((school) => (
						<button
							key={school}
							type="button"
							aria-pressed={filter.school === school}
							onClick={() => onFilter({ ...filter, school })}
							className={chip(filter.school === school)}
						>
							{school !== "all" && (
								<span
									aria-hidden
									className="size-2.5 shrink-0 rounded-full ring-1 ring-white/25"
									style={{ background: schoolColour(school) }}
								/>
							)}
							{school === "all" ? strings.allSchools : texts[school]?.name}
						</button>
					))}
				</fieldset>
				<p
					aria-live="polite"
					className="sr-only md:not-sr-only md:ml-auto md:shrink-0 text-[13px] text-ink-600"
				>
					{strings.shownCount(shown)}
				</p>
			</div>
		</header>
	);
};
