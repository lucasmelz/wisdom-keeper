import { useEffect, useId, useRef } from "react";
import { focusRing } from "../app/styles";
import type { Language } from "../cards";
import type { ScoredCombination, Seat } from "../engine";
import { CloseIcon, roundButton, serifFont } from "../shared/look";
import { reasonFor } from "./reasons";
import { type Opponent, tableStrings, versusStrings } from "./strings";

/** Each side's colour, as Tailwind classes: yellow for you, blue for them. */
const sideColour = {
	you: { dot: "bg-accent", text: "text-accent" },
	opponent: { dot: "bg-opponent", text: "text-opponent" },
} as const;

type Entry = { side: keyof typeof sideColour; scored: ScoredCombination };

/**
 * Every Combination of both sides, newest first: by turn, and within a turn
 * the one formed last first.
 */
const newestFirst = (
	combinations: [ScoredCombination[], ScoredCombination[]],
	you: Seat,
): Entry[] =>
	combinations
		.flatMap((list, seat) =>
			list.map((scored, order) => ({
				side: seat === you ? ("you" as const) : ("opponent" as const),
				scored,
				order,
			})),
		)
		.sort((a, b) => b.scored.turn - a.scored.turn || b.order - a.order)
		.map(({ side, scored }) => ({ side, scored }));

type HistoryDrawerProps = {
	language: Language;
	/** Who sits across the table, for the words that name them. */
	opponent?: Opponent["kind"];
	/** Each side's Combinations in the order they formed, indexed by Seat. */
	combinations: [ScoredCombination[], ScoredCombination[]];
	you: Seat;
	onClose: () => void;
};

/**
 * The drawer at the right of the table, opened from its edge tab or H: every
 * Combination so far, newest first, with its turn, side, reason and points
 * in that side's colour. The table stays playable while it is open.
 */
const HistoryDrawer = ({
	language,
	opponent = "computer",
	combinations,
	you,
	onClose,
}: HistoryDrawerProps) => {
	const strings = tableStrings(language, opponent);
	const words = strings.history;
	const titleId = useId();
	const close = useRef<HTMLButtonElement>(null);
	// Focus moves into the drawer, and back to where it was on closing.
	useEffect(() => {
		const before = document.activeElement;
		close.current?.focus();
		return () => {
			if (before instanceof HTMLElement) before.focus();
		};
	}, []);
	const entries = newestFirst(combinations, you);

	return (
		<aside
			aria-labelledby={titleId}
			onKeyDown={(event) => {
				if (event.key === "Escape") {
					event.stopPropagation();
					onClose();
				}
			}}
			className="absolute right-0 top-16 bottom-0 z-30 flex flex-col gap-3.5 w-100 max-w-full px-6 py-5.5 bg-coal-925 border-l border-coal-675 shadow-[-20px_0_40px_color-mix(in_srgb,black_50%,transparent)]"
		>
			<div className="flex items-center">
				<h2
					id={titleId}
					className={`${serifFont} m-0 text-2xl font-semibold text-ink-50`}
				>
					{words.title}
				</h2>
				<button
					ref={close}
					type="button"
					aria-label={words.close}
					onClick={onClose}
					className={`${roundButton} ml-auto`}
				>
					<CloseIcon />
				</button>
			</div>
			<p className="m-0 text-[13px] text-ink-500">{words.subtitle}</p>
			{entries.length === 0 ? (
				<p className="m-0 py-3 border-t border-coal-750 text-[15px] text-ink-700">
					{words.empty}
				</p>
			) : (
				<ol className="m-0 p-0 list-none overflow-y-auto">
					{entries.map(({ side, scored }) => {
						const colour = sideColour[side];
						const name = side === "you" ? strings.you : strings.computer;
						return (
							<li
								// A Combination forms once: its side, turn and Cards name it.
								key={`${side}-${scored.turn}-${JSON.stringify(scored.combination)}`}
								className="flex items-start gap-3 py-3 border-t border-coal-750"
							>
								<span
									aria-hidden="true"
									className={`size-2.5 mt-1.5 shrink-0 rounded-full ${colour.dot}`}
								/>
								<span className="flex-1 flex flex-col gap-0.75">
									<span className="text-xs text-ink-500">
										{words.turn(scored.turn, name)}
									</span>{" "}
									<span className="text-[15px] leading-[1.4] text-ink-100">
										{reasonFor(scored, language)}
									</span>
								</span>{" "}
								<span className={`text-[15px] font-bold ${colour.text}`}>
									+{scored.points}
								</span>
							</li>
						);
					})}
				</ol>
			)}
		</aside>
	);
};

/** The tab at the right edge of the table that opens the history drawer. */
const HistoryTab = ({
	language,
	onOpen,
}: {
	language: Language;
	onOpen: () => void;
}) => {
	const words = versusStrings[language].history;
	return (
		<button
			type="button"
			aria-label={words.open}
			onClick={onOpen}
			className={`absolute right-0 top-[40%] z-20 w-10 h-37.5 rounded-l-[10px] border border-r-0 border-coal-600 bg-coal-900 hover:bg-coal-700 text-[13px] font-medium text-ink-250 [writing-mode:vertical-rl] cursor-pointer ${focusRing}`}
		>
			{words.tab}
		</button>
	);
};

export { HistoryDrawer, HistoryTab };
export type { HistoryDrawerProps };
