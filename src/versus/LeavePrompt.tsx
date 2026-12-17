import { useEffect, useId, useRef } from "react";
import type { LeavePromptProps } from "../app/LeaveGameGuard";
import { useSettings } from "../app/settings";
import { pill, serifFont } from "../shared/look";
import { popup, primaryButton } from "./look";
import { type Opponent, versusStrings } from "./strings";

/**
 * "Leave this game?" in Versus mode's look: the centred popup over the
 * dimmed table, saying what leaving does to a game against the Computer or
 * in a Room. Keep playing has focus, and Escape stays.
 */
const LeavePrompt = ({
	onLeave,
	onStay,
	against,
}: LeavePromptProps & { against: Opponent["kind"] }) => {
	const strings =
		versusStrings[useSettings((settings) => settings.language)].leavePrompt;
	const titleId = useId();
	const bodyId = useId();
	const stay = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		stay.current?.focus();
	}, []);
	// Escape stays, wherever focus is (there is no focus trap).
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") onStay();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onStay]);

	return (
		// Above every overlay of the table, the game-over card included.
		<div className="fixed inset-0 z-[100] flex items-center justify-center bg-ground/60">
			<div
				role="alertdialog"
				aria-modal="true"
				aria-labelledby={titleId}
				aria-describedby={bodyId}
				className={`${popup} w-110 max-w-[calc(100vw-40px)] items-center gap-4 text-center`}
			>
				<h2
					id={titleId}
					className={`${serifFont} m-0 text-[26px] font-semibold text-ink-50`}
				>
					{strings.title}
				</h2>
				<p id={bodyId} className="m-0 text-base leading-relaxed text-ink-200">
					{against === "computer" ? strings.computer : strings.room}
				</p>
				<div className="flex flex-wrap gap-2.5 justify-center mt-2">
					<button type="button" onClick={onLeave} className={primaryButton}>
						{strings.leaveGame}
					</button>
					<button
						ref={stay}
						type="button"
						onClick={onStay}
						className={`${pill} h-12 px-5`}
					>
						{strings.keepPlaying}
					</button>
				</div>
			</div>
		</div>
	);
};

/** The prompt for a game against the Computer. */
const ComputerLeavePrompt = (props: LeavePromptProps) => (
	<LeavePrompt {...props} against="computer" />
);

/** The prompt for a game in a Room. */
const RoomLeavePrompt = (props: LeavePromptProps) => (
	<LeavePrompt {...props} against="online" />
);

export { ComputerLeavePrompt, RoomLeavePrompt };
