import { useId } from "react";
import { Link, useLocation } from "react-router";
import { focusRing } from "../app/styles";
import type { Language } from "../cards";
import { CardThumbnail } from "./CardThumbnail";
import { eyebrow, serifFont } from "./look";
import { galleryStrings } from "./strings";
import type { StudyEntry } from "./study";

// What the inspector says about a Card: who or what it is, and the
// Combinations it makes with other Cards.

/**
 * The Card's type, School, name, dates and description, then its study
 * note if it has one. `compact` is the phone's bottom sheet.
 */
export const CardInfo = ({
	entry,
	language,
	compact = false,
	className = "",
}: {
	entry: StudyEntry;
	language: Language;
	compact?: boolean;
	className?: string;
}) => {
	const strings = galleryStrings[language];
	const titleId = useId();

	return (
		<section
			aria-labelledby={titleId}
			className={`flex flex-col ${compact ? "gap-3" : "gap-[18px]"} ${className}`}
		>
			<div className={`flex flex-col ${compact ? "gap-1" : "gap-1.5"}`}>
				<p className={eyebrow}>
					{entry.kind}
					{entry.school && ` · ${entry.school}`}
				</p>
				<div
					className={
						compact ? "flex flex-wrap items-baseline gap-x-2.5" : "contents"
					}
				>
					<h2
						id={titleId}
						className={`font-semibold text-[#f4f1ea] ${serifFont} ${
							compact ? "text-2xl" : "text-[44px] leading-[1.05]"
						}`}
					>
						{entry.name}
					</h2>
					{entry.dates && (
						<p
							className={`text-[#b9b3a8] ${compact ? "text-[13px]" : "text-[17px]"}`}
						>
							{entry.dates}
						</p>
					)}
				</div>
			</div>
			<p
				className={`text-[#ddd8cf] ${compact ? "text-[15px] leading-normal" : "text-[17px] leading-relaxed"}`}
			>
				{entry.description}
			</p>
			{entry.studyText && (
				<div className="flex flex-col gap-1.5 border-t border-[#2a2a2a] pt-3.5">
					<h3 className={eyebrow}>{strings.studyNote}</h3>
					<p className="text-[15px] leading-normal text-[#cfc9bf]">
						{entry.studyText}
					</p>
				</div>
			)}
		</section>
	);
};

/**
 * The Card's Combinations, each a link to the other Card with its Versus
 * points. On the desktop they hang off the Card on thin connector lines;
 * `compact` lists them as rows for the phone's bottom sheet.
 */
export const CombinationList = ({
	entry,
	language,
	compact = false,
	className = "",
}: {
	entry: StudyEntry;
	language: Language;
	compact?: boolean;
	className?: string;
}) => {
	const strings = galleryStrings[language];
	const headingId = useId();
	// Keep the inspector's history state, so Back still closes it.
	const { state } = useLocation();
	if (entry.combinations.length === 0) return null;

	return (
		<section
			aria-labelledby={headingId}
			className={`relative flex flex-col gap-2 ${className}`}
		>
			<h3 id={headingId} className={eyebrow}>
				{strings.combinationsHeading}
			</h3>
			<div className="relative">
				{!compact && (
					// From the Card into the list's spine. Kept outside the list, so
					// the first and last rows trim the spine to their middles.
					<span
						aria-hidden
						className="absolute right-[calc(100%-23px)] top-1/2 w-[84px] h-0.5 bg-[#f2cf4a]"
					/>
				)}
				<ul className={`flex flex-col ${compact ? "gap-2" : ""}`}>
					{entry.combinations.map((combination) => (
						<li
							key={combination.cardId}
							className={
								compact
									? ""
									: "relative py-2 pl-10 before:absolute before:left-[22px] before:top-0 before:bottom-0 before:w-0.5 before:bg-[#4a4220] first:before:top-1/2 last:before:bottom-1/2 after:absolute after:left-[22px] after:top-1/2 after:w-[18px] after:h-0.5 after:bg-[#4a4220]"
							}
						>
							<Link
								to={`/gallery/${combination.cardId}`}
								replace
								state={state}
								aria-label={`${combination.name}, ${combination.relation}, ${strings.points(combination.points)}`}
								className={`flex items-center rounded-lg ${focusRing} ${
									compact
										? "gap-2.5 min-h-11 bg-[#1f1f1f] hover:bg-[#2a2a2a] p-1.5 pr-3"
										: "gap-3.5 hover:bg-white/5"
								}`}
							>
								<CardThumbnail
									id={combination.cardId}
									className={compact ? "w-[30px]" : "w-[74px]"}
								/>
								{compact ? (
									<>
										<span className="flex-1 text-sm font-medium text-[#f4f1ea]">
											{combination.name}
											<span className="font-normal text-[#a8a296]">
												{" "}
												· {combination.relation}
											</span>
										</span>
										<span className="font-bold text-[#f2cf4a]">
											+{combination.points}
										</span>
									</>
								) : (
									<span className="flex flex-col gap-0.5">
										<span className="text-base font-medium text-[#f4f1ea]">
											{combination.name}
										</span>
										<span className="text-[13px] text-[#a8a296]">
											{combination.relation}
										</span>
										<span className="text-sm font-bold text-[#f2cf4a]">
											+{combination.points}
										</span>
									</span>
								)}
							</Link>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
};
