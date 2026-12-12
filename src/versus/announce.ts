import type { CardId, Language } from "../cards";
import {
	type PlayerView,
	type Seat,
	type SeenEvent,
	type Step,
	otherSeat,
} from "../engine";
import { cardName, reasonFor } from "./reasons";
import { type Opponent, tableStrings } from "./strings";
import { discarding } from "./tableGame";

type OpponentKind = Opponent["kind"];

// What the table's live region says, so a screen-reader user can follow and
// play a game: each move as it happens, and the table read aloud with T.
// Kept as data and put into words in the current language when shown.

/** One entry of the live region. */
type Said =
	/** A move, with what it did and what you may know of the game after it. */
	| { id: number; kind: "move"; events: SeenEvent[]; view: PlayerView }
	/** The table read aloud, as it was when T was pressed. */
	| { id: number; kind: "table"; view: PlayerView }
	/** How to play, then whose turn it is, as the game starts. */
	| { id: number; kind: "start"; view: PlayerView };

/**
 * Whose turn starts: yours with its first step, such as "Your turn: Draw.",
 * or the opponent's, as its chip says. A draw that can't be from the Deck
 * says so, as the instruction line does.
 */
const sayTurn = (
	seat: Seat,
	step: Step,
	view: PlayerView,
	language: Language,
	opponent: OpponentKind,
): string => {
	const strings = tableStrings(language, opponent);
	if (seat !== view.seat) return strings.thinking;
	// A turn starts on Draw, or on Play once nothing is left to draw.
	if (step === "play") return `${strings.yourTurn}: ${strings.steps.play}.`;
	const turn = `${strings.yourTurn}: ${strings.steps.draw}.`;
	const agora = view.rules.agoraSize;
	if (view.compensationDraw)
		return `${turn} ${strings.instructions.drawCompensation(agora)}`;
	if (view.deckSize === 0)
		return `${turn} ${strings.instructions.drawAgora(agora)}`;
	return turn;
};

/** What a move did, in words, from your side of the table. */
const sayMove = (
	events: SeenEvent[],
	view: PlayerView,
	language: Language,
	opponent: OpponentKind,
): string[] => {
	const strings = tableStrings(language, opponent);
	const say = strings.say;
	const name = (id: CardId) => cardName(id, language);
	const you = view.seat;
	const lastCombination = events
		.filter((event) => event.kind === "combination")
		.at(-1);
	const over = events.some((event) => event.kind === "gameOver");
	const lines = events.flatMap((event): string[] => {
		// The wording for the side that moved.
		const sideSays =
			"seat" in event && event.seat === you ? say.you : say.computer;
		switch (event.kind) {
			case "draw": {
				const refill =
					event.refill === null ? [] : [say.refill(name(event.refill))];
				// An opponent's draw from the Deck may come without its Card.
				const card = event.card === null ? null : name(event.card);
				if (event.from.kind === "agora" && card !== null)
					return [sideSays.drawAgora(card), ...refill];
				// Only you may know the Card drawn from the Deck.
				return [
					event.seat === you && card !== null
						? say.youDrawDeck(card)
						: say.computerDrawDeck,
				];
			}
			case "play":
				return [sideSays.play(name(event.card))];
			case "playNothing":
				return [sideSays.playNothing];
			case "discard":
				return [sideSays.discard(name(event.card))];
			case "combination":
				return [
					`${strings.combinationFormed(event.scored.points)}: ${reasonFor(event.scored, language)}.`,
					// The scores after the move's last Combination; the game's end
					// says its own.
					...(event === lastCombination && !over
						? [say.scores(view.scores[you], view.scores[otherSeat(you)])]
						: []),
				];
			case "turnChange":
				return [sayTurn(event.seat, event.step, view, language, opponent)];
			case "gameOver": {
				const { winner, sides } = event.result;
				const outcome =
					winner === null
						? say.result.draw
						: winner === you
							? say.result.win
							: say.result.lose;
				return [
					`${outcome} ${say.scores(sides[you].total, sides[otherSeat(you)].total)}`,
				];
			}
		}
	});
	// A move that leaves your Hand over the limit starts your Discard step.
	return discarding(view) ? [...lines, strings.instructions.discard] : lines;
};

/**
 * The table read aloud: your Hand and the Agora, each Card with the digit key
 * that takes it, the Deck, then your Area and the opponent's.
 */
const sayTable = (
	view: PlayerView,
	language: Language,
	opponent: OpponentKind,
): string[] => {
	const strings = tableStrings(language, opponent);
	const name = (id: CardId) => cardName(id, language);
	const row = (label: string, cards: string[]) =>
		`${label}: ${cards.length > 0 ? cards.join(", ") : strings.say.empty}.`;
	const keyed = (cards: (CardId | null)[]) =>
		cards.flatMap((id, index) =>
			id === null ? [] : [`${index + 1} ${name(id)}`],
		);
	return [
		row(strings.say.hand, keyed(view.hand)),
		row(strings.agora, keyed(view.agora)),
		`${strings.deckLeft(view.deckSize)}.`,
		row(strings.yourArea, view.areas[view.seat].map(name)),
		row(strings.computerArea, view.areas[otherSeat(view.seat)].map(name)),
	];
};

/** An entry of the live region in words. */
const sayEntry = (
	said: Said,
	language: Language,
	opponent: OpponentKind,
): string => {
	const { view } = said;
	if (said.kind === "start") {
		const { agoraSize, handLimit } = view.rules;
		const { say } = tableStrings(language, opponent);
		// A Hand holds one over the limit at its Discard step.
		const intro = say.intro(agoraSize, handLimit + 1, handLimit);
		const turn = sayTurn(view.toAct, view.step, view, language, opponent);
		return `${say.opening} ${intro} ${turn}`;
	}
	if (said.kind === "table")
		return sayTable(view, language, opponent).join(" ");
	return sayMove(said.events, view, language, opponent).join(" ");
};

export { sayEntry };
export type { Said };
