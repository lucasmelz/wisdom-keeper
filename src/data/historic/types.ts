import type { CardId } from "../../cards";

/** Where a Card goes on the Historic mode board. */
type HistoricSlot = {
	card: CardId;
	position: [number, number, number];
	/** Label colour on the board, if not the Card's own font colour. */
	fontColor?: string;
};

/** A line drawn on the board between two Cards once both are placed. */
type HistoricConnection = {
	cards: [CardId, CardId];
	points: [number, number, number][];
};

export type { HistoricConnection, HistoricSlot };
