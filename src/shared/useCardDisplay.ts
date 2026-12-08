import { useSettings } from "../app/settings";
import type { CardId } from "../cards";
import { type CardDisplay, cardDisplay } from "./cardDisplay";

/** What the Card component draws for a Card, in the player's language. */
const useCardDisplay = (id: CardId): CardDisplay => {
	const language = useSettings((settings) => settings.language);
	return cardDisplay(id, language);
};

export { useCardDisplay };
