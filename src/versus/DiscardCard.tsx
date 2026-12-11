import { useEffect, useId, useRef } from "react";
import type { Language } from "../cards";
import { serifFont } from "../shared/look";
import { popup, primaryButton } from "./look";
import { versusStrings } from "./strings";

type DiscardCardProps = {
	language: Language;
	handSize: number;
	handLimit: number;
	/** The name of the Card picked to go, or null before one is picked. */
	picked: string | null;
	onDiscard: () => void;
};

/**
 * Step 3 of 3, while a Hand is over the limit: says the discarded Card leaves
 * the game, and discards the picked one. It takes focus when it opens.
 */
const DiscardCard = ({
	language,
	handSize,
	handLimit,
	picked,
	onDiscard,
}: DiscardCardProps) => {
	const strings = versusStrings[language].discard;
	const titleId = useId();
	const card = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		card.current?.focus();
	}, []);

	return (
		// Not modal: the Hand stays in reach to pick the Card that goes.
		<dialog
			open
			ref={card}
			aria-labelledby={titleId}
			tabIndex={-1}
			className={`${popup} static m-0 max-w-none max-h-none text-ink-100 w-130 items-center text-center gap-3 outline-none`}
		>
			<span className="text-xs uppercase tracking-[0.12em] font-medium text-accent">
				{strings.stepOf}
			</span>
			<h2
				id={titleId}
				className={`${serifFont} m-0 text-[28px] font-semibold text-ink-50`}
			>
				{strings.title}
			</h2>
			<p className="m-0 text-base leading-relaxed text-ink-200">
				{strings.body(handSize, handLimit)}
			</p>
			<div className="flex gap-2.5 items-center justify-center mt-1 min-h-12">
				{picked === null ? (
					<p className="m-0 text-sm text-ink-400">{strings.pick(handSize)}</p>
				) : (
					<>
						<button type="button" onClick={onDiscard} className={primaryButton}>
							{strings.button(picked)}
						</button>
						<span className="text-[13px] text-ink-500">{strings.orEnter}</span>
					</>
				)}
			</div>
		</dialog>
	);
};

export { DiscardCard };
