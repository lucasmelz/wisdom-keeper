import type { Language } from "../cards";
import { type Said, sayEntry } from "./announce";

/**
 * The table's live region, hidden from sight: a screen reader reads out each
 * new entry as it is added.
 */
const Announcer = ({
	language,
	said,
}: { language: Language; said: Said[] }) => (
	<div role="log" className="sr-only">
		{said.map((entry) => (
			<p key={entry.id}>{sayEntry(entry, language)}</p>
		))}
	</div>
);

export { Announcer };
