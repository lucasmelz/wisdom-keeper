import type { Language } from "../cards";
import { type Said, sayEntry } from "./announce";
import type { Opponent } from "./strings";

/**
 * The table's live region, hidden from sight: a screen reader reads out each
 * new entry as it is added.
 */
const Announcer = ({
	language,
	opponent = "computer",
	said,
}: {
	language: Language;
	/** Who sits across the table, for the words that name them. */
	opponent?: Opponent["kind"];
	said: Said[];
}) => (
	<div role="log" className="sr-only">
		{said.map((entry) => (
			<p key={entry.id}>{sayEntry(entry, language, opponent)}</p>
		))}
	</div>
);

export { Announcer };
