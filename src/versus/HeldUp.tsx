import { useEffect, useId, useRef } from "react";
import type { Language } from "../cards";
import { pill, serifFont } from "../shared/look";
import { popup, primaryButton, statusChip } from "./look";
import { versusStrings } from "./strings";

// What holds a Room's game up, as its table shows it: a chip in the
// scoreboard bar, and the card that asks the Host about an opponent who
// stayed away. The table stays on show, dimmed and locked.

type HeldUp =
	/** This side lost the opponent, and is on its way back. */
	| { kind: "reconnecting" }
	/** The opponent is away, for a moment so far. */
	| { kind: "opponentReconnecting" }
	/** The opponent stayed away: wait on, or end the game? */
	| {
			kind: "opponentDisconnected";
			onKeepWaiting: () => void;
			onEndGame: () => void;
	  }
	/** You chose to wait. */
	| { kind: "opponentAwaited"; onEndGame: () => void };

/**
 * The bar's chip, with End game beside it while you keep waiting. With
 * nothing held up it is an empty live region, so that a screen reader hears
 * of the next drop.
 */
const HeldUpChip = ({
	language,
	held,
}: {
	language: Language;
	held: HeldUp | null;
}) => {
	const words = versusStrings[language].online.heldUp;
	const chip = useRef<HTMLOutputElement>(null);
	const kind = held?.kind;
	useEffect(() => {
		// Keep waiting went away with its card. Its focus goes to the chip, not
		// to End game, which a second Enter would press.
		if (kind === "opponentAwaited") chip.current?.focus();
	}, [kind]);
	return (
		<>
			<output
				ref={chip}
				tabIndex={-1}
				className={held ? `${statusChip} outline-none` : "sr-only"}
			>
				{held && (
					<>
						<span
							aria-hidden="true"
							className="size-2 rounded-full bg-opponent"
						/>
						{held.kind === "reconnecting"
							? words.reconnecting
							: held.kind === "opponentAwaited"
								? words.opponentAwaited
								: words.opponentReconnecting}
					</>
				)}
			</output>
			{held?.kind === "opponentAwaited" && (
				<button
					type="button"
					onClick={held.onEndGame}
					className={`${pill} ml-2.5 whitespace-nowrap`}
				>
					{words.endGame}
				</button>
			)}
		</>
	);
};

/**
 * "Your opponent disconnected", over the dimmed table. Keep waiting has
 * focus, unless "Leave this game?" is open over it and has it already.
 */
const OpponentDisconnected = ({
	language,
	onKeepWaiting,
	onEndGame,
}: {
	language: Language;
	onKeepWaiting: () => void;
	onEndGame: () => void;
}) => {
	const words = versusStrings[language].online.heldUp;
	const titleId = useId();
	const bodyId = useId();
	const keepWaiting = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (!document.activeElement?.closest('[role="alertdialog"]'))
			keepWaiting.current?.focus();
	}, []);
	return (
		<dialog
			open
			aria-labelledby={titleId}
			aria-describedby={bodyId}
			className={`${popup} w-120 max-w-full items-center text-center gap-3`}
		>
			<h2
				id={titleId}
				className={`${serifFont} m-0 text-[26px] leading-tight font-semibold text-ink-50`}
			>
				{words.title}
			</h2>
			<p id={bodyId} className="m-0 text-base leading-relaxed text-ink-200">
				{words.body}
			</p>
			<div className="flex flex-wrap justify-center gap-2.5 mt-1.5">
				<button
					ref={keepWaiting}
					type="button"
					onClick={onKeepWaiting}
					className={primaryButton}
				>
					{words.keepWaiting}
				</button>
				<button
					type="button"
					onClick={onEndGame}
					className={`${pill} h-12 px-5.5`}
				>
					{words.endGame}
				</button>
			</div>
		</dialog>
	);
};

export { HeldUpChip, OpponentDisconnected };
export type { HeldUp };
