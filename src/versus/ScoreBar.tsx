import { type RefObject, useId } from "react";
import type { Language } from "../cards";
import { SettingsMenu } from "../shared/SettingsMenu";
import { roundButton, serifFont } from "../shared/look";
import { type HeldUp, HeldUpChip } from "./HeldUp";
import { statusChip } from "./look";
import {
	type Opponent,
	opponentLine,
	tableStrings,
	versusStrings,
} from "./strings";

type Side = { score: number; combinations: number };

/** Whose turn it is, and for the player, which step they are on. */
type Turn =
	| { kind: "yours"; step: "draw" | "play" | "discard" }
	/** The opponent's turn, the Computer's or a Room opponent's. */
	| { kind: "opponent" }
	/** Nobody's for now: a Room's other side is out of reach. */
	| { kind: "held" }
	| { kind: "over" };

type ScoreBarProps = {
	language: Language;
	you: Side;
	opponent: Side & { hand: number };
	/** Who sits across the table: the Computer, or a Room opponent. */
	against: Opponent;
	turn: Turn;
	/** In a Room: what holds the game up, or null. */
	held?: HeldUp | null;
	onHelp: () => void;
	/** The Settings button, which gets focus back after the leave prompt. */
	settingsButton?: RefObject<HTMLButtonElement | null>;
	/** Told when the Settings panel opens or closes. */
	onSettingsOpen?: (open: boolean) => void;
};

const stepOrder = ["draw", "play", "discard"] as const;

/** Draw › Play › Discard: done steps grey with ✓, the current one filled. */
const StepChips = ({
	language,
	step,
}: {
	language: Language;
	step: (typeof stepOrder)[number];
}) => {
	const strings = versusStrings[language];
	const current = stepOrder.indexOf(step);
	return (
		<ol aria-label={strings.yourTurn} className="flex items-center gap-2">
			{stepOrder.map((name, index) => {
				const done = index < current;
				const look = done
					? "text-ink-700 border-coal-700"
					: index === current
						? "bg-accent text-on-accent border-accent"
						: "text-ink-200 border-coal-550";
				return (
					<li
						key={name}
						aria-current={index === current ? "step" : undefined}
						// The › between chips is drawn by CSS, so it isn't read out.
						className={`flex items-center ${index > 0 ? "before:content-['›'] before:mr-2 before:text-ink-700" : ""}`}
					>
						<span
							className={`flex items-center gap-1.5 text-sm font-medium px-3.5 py-[7px] rounded-full border ${look}`}
						>
							{done && <span aria-hidden="true">✓ </span>}
							{strings.steps[name]}
							{done && <span className="sr-only">, {strings.done}</span>}
						</span>
					</li>
				);
			})}
		</ol>
	);
};

/**
 * The bar across the top of the table: you on the left, the step chips in
 * the middle, the opponent on the right, then "?" and Settings.
 */
const ScoreBar = ({
	language,
	you,
	opponent,
	against: who,
	turn,
	held,
	onHelp,
	settingsButton,
	onSettingsOpen,
}: ScoreBarProps) => {
	const strings = tableStrings(language, who.kind);
	const youId = useId();
	const computerId = useId();
	// The side not on its turn dims; neither does once the game is over.
	const dim = "opacity-45 transition-opacity";
	const youDim =
		turn.kind === "opponent" || turn.kind === "held"
			? dim
			: "transition-opacity";
	const computerDim = turn.kind === "yours" ? dim : "transition-opacity";
	return (
		<header className="flex items-center gap-5 h-16 px-5 bg-coal-950 border-b border-coal-800">
			<fieldset
				aria-labelledby={youId}
				className={`flex items-center gap-3 min-w-75 m-0 p-0 border-0 ${youDim}`}
			>
				<span aria-hidden="true" className="size-3 rounded-full bg-accent" />
				<span id={youId} className="text-[15px] font-bold">
					{strings.you}
				</span>
				<span className={`${serifFont} text-3xl font-semibold text-accent`}>
					{you.score}
				</span>
				<span className="text-[13px] text-ink-500">
					{strings.combinations(you.combinations)}
				</span>
			</fieldset>
			<div className="flex-1 flex justify-center items-center">
				{turn.kind === "yours" && (
					<StepChips language={language} step={turn.step} />
				)}
				{turn.kind === "opponent" && (
					// The table's live region says this already: quiet here, so a
					// screen reader doesn't read it twice.
					<output aria-live="off" className={statusChip}>
						<span
							aria-hidden="true"
							className="size-2 rounded-full bg-opponent"
						/>
						{strings.thinking}
					</output>
				)}
				{held !== undefined && <HeldUpChip language={language} held={held} />}
			</div>
			<fieldset
				aria-labelledby={computerId}
				className={`flex items-center justify-end gap-3 min-w-75 m-0 p-0 border-0 ${computerDim}`}
			>
				<span className="text-[13px] text-ink-500">
					{strings.opponentSummary(opponent.hand, opponent.combinations)}
				</span>
				<span className={`${serifFont} text-3xl font-semibold text-opponent`}>
					{opponent.score}
				</span>
				<span className="flex flex-col leading-tight">
					<span id={computerId} className="text-[15px] font-bold">
						{strings.computer}
					</span>
					<span className="text-xs text-ink-500">
						{opponentLine(language, who)}
					</span>
				</span>
				<span aria-hidden="true" className="size-3 rounded-full bg-opponent" />
			</fieldset>
			<button
				type="button"
				aria-label={strings.shortcutsButton}
				onClick={onHelp}
				className={`${roundButton} font-bold`}
			>
				?
			</button>
			<SettingsMenu
				language={language}
				size="table"
				className="shrink-0"
				buttonRef={settingsButton}
				onOpenChange={onSettingsOpen}
			/>
		</header>
	);
};

export { ScoreBar };
export type { ScoreBarProps, Turn };
