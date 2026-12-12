import type { Language } from "../cards";
import type { ScoredCombination } from "../engine";
import { serifFont, uiFont } from "../shared/look";
import { reasonFor } from "./reasons";
import { versusStrings } from "./strings";

/**
 * The banner beside an Area when a Combination forms there, for either side:
 * its points over the reason it scored, such as "Combination · +3" over
 * Thales of Miletus held "Thales's Theorem". It never takes the focus, and
 * stays quiet: the table's live region says the reason already.
 */
const CombinationBanner = ({
	language,
	scored,
}: {
	language: Language;
	scored: ScoredCombination;
}) => (
	<output
		aria-live="off"
		className={`${uiFont} flex flex-col gap-1 w-82.5 px-4.5 py-3.5 rounded-xl bg-combination border border-combination-border shadow-2xl shadow-black/60 whitespace-normal`}
	>
		<span className="text-xs uppercase tracking-[0.12em] font-medium text-accent">
			{versusStrings[language].combinationFormed(scored.points)}
		</span>
		<span className={`${serifFont} text-xl leading-[1.3] text-ink-50`}>
			{reasonFor(scored, language)}
		</span>
	</output>
);

export { CombinationBanner };
