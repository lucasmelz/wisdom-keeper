import { useId } from "react";
import { Link, useLocation } from "react-router";
import { focusRing } from "../app/styles";
import type { Language } from "../cards";
import { galleryStrings } from "./strings";
import type { StudyEntry } from "./study";

/**
 * The Gallery's study sidebar for one Card: its type, School, dates,
 * description, Combinations with their Versus points, and the study note.
 * Each Combination links to the other Card.
 */
export const StudySidebar = ({
	entry,
	language,
	className = "",
}: {
	entry: StudyEntry;
	language: Language;
	className?: string;
}) => {
	const strings = galleryStrings[language];
	const titleId = useId();
	// Keep the inspector's history state, so Back still closes it.
	const { state } = useLocation();

	return (
		<section
			aria-labelledby={titleId}
			className={`text-stone-100 space-y-4 ${className}`}
		>
			<div>
				<p className="text-xs uppercase tracking-widest text-amber-300">
					{entry.kind}
					{entry.school && ` · ${entry.school}`}
				</p>
				<h2 id={titleId} className="text-2xl font-serif">
					{entry.name}
				</h2>
				{entry.dates && <p className="text-sm text-stone-300">{entry.dates}</p>}
			</div>
			<p className="text-sm leading-relaxed text-stone-200">
				{entry.description}
			</p>
			<div>
				<h3 className="text-xs uppercase tracking-widest text-amber-300 mb-1">
					{strings.combinationsHeading}
				</h3>
				<ul className="space-y-1">
					{entry.combinations.map((combination) => (
						<li key={combination.cardId}>
							<Link
								to={`/gallery/${combination.cardId}`}
								replace
								state={state}
								aria-label={`${combination.name}, ${combination.relation}, ${strings.points(combination.points)}`}
								className={`flex items-center gap-2 rounded-md bg-white/5 hover:bg-white/15 px-2 py-1.5 text-sm ${focusRing}`}
							>
								<span className="flex-1">
									{combination.name}
									<span className="text-stone-300">
										{" "}
										· {combination.relation}
									</span>
								</span>
								<span className="font-mono text-amber-300">
									+{combination.points}
								</span>
							</Link>
						</li>
					))}
				</ul>
			</div>
			{entry.studyText && (
				<div className="border-t border-white/20 pt-2">
					<h3 className="text-xs uppercase tracking-widest text-amber-300 mb-1">
						{strings.studyNote}
					</h3>
					<p className="text-sm italic text-stone-200">{entry.studyText}</p>
				</div>
			)}
		</section>
	);
};
