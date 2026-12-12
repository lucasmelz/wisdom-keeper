import type { CardId, Language } from "../cards";
import {
	type GameEvent,
	type PlayerView,
	type Seat,
	type Step,
	otherSeat,
} from "../engine";
import { discarding } from "./computerGame";
import { cardName, reasonFor } from "./reasons";
import { versusStrings } from "./strings";

// What the table's live region says, so a screen-reader user can follow and
// play a game: each move as it happens, and the table read aloud with T.
// Kept as data and put into words in the current language when shown.

/** One entry of the live region. */
type Said =
	/** A move, with what it did and what you may know of the game after it. */
	| { id: number; kind: "move"; events: GameEvent[]; view: PlayerView }
	/** The table read aloud, as it was when T was pressed. */
	| { id: number; kind: "table"; view: PlayerView }
	/** How to play, then whose turn it is, as the game starts. */
	| { id: number; kind: "start"; view: PlayerView };

/**
 * Whose turn starts: yours with its first step, such as "Your turn: Draw.",
 * or the Computer's, as its chip says. A draw that can't be from the Deck
 * says so, as the instruction line does.
 */
const sayTurn = (
	seat: Seat,
	step: Step,
	view: PlayerView,
	language: Language,
): string => {
	const strings = versusStrings[language];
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
	events: GameEvent[],
	view: PlayerView,
	language: Language,
): string[] => {
	const strings = versusStrings[language];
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
				if (event.from.kind === "agora")
					return [sideSays.drawAgora(name(event.card)), ...refill];
				// Only you may know the Card drawn from the Deck.
				return [
					event.seat === you
						? say.youDrawDeck(name(event.card))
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
				return [sayTurn(event.seat, event.step, view, language)];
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
 * that takes it, the Deck, then your Area and the Computer's.
 */
const sayTable = (view: PlayerView, language: Language): string[] => {
	const strings = versusStrings[language];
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
const sayEntry = (said: Said, language: Language): string => {
	const { view } = said;
	if (said.kind === "start") {
		const { agoraSize, handLimit } = view.rules;
		// A Hand holds one over the limit at its Discard step.
		const intro = versusStrings[language].say.intro(
			agoraSize,
			handLimit + 1,
			handLimit,
		);
		return `${intro} ${sayTurn(view.toAct, view.step, view, language)}`;
	}
	if (said.kind === "table") return sayTable(view, language).join(" ");
	return sayMove(said.events, view, language).join(" ");
};

export { sayEntry };
export type { Said };
