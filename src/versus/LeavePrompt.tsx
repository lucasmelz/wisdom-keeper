import { useEffect, useId, useRef } from "react";
import type { LeavePromptProps } from "../app/LeaveGameGuard";
import { useSettings } from "../app/settings";
import { shellStrings } from "../app/strings";
import { pill, serifFont } from "../shared/look";
import { popup, primaryButton } from "./look";

/**
 * "Leave this game?" in Versus mode's look, like the shortcuts sheet: a dark
 * card over the dimmed table. Keep playing has focus, and Escape stays.
 */
const LeavePrompt = ({ onLeave, onStay }: LeavePromptProps) => {
	const strings = shellStrings[useSettings((settings) => settings.language)];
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
				className={`${popup} w-110 gap-4`}
			>
				<h2
					id={titleId}
					className={`${serifFont} m-0 text-[26px] font-semibold text-ink-50`}
				>
					{strings.leaveTitle}
				</h2>
				<p id={bodyId} className="m-0 text-base leading-relaxed text-ink-200">
					{strings.leaveBody}
				</p>
				<div className="flex gap-2.5 justify-end mt-2">
					<button type="button" onClick={onLeave} className={`${pill} h-12`}>
						{strings.leave}
					</button>
					<button
						ref={stay}
						type="button"
						onClick={onStay}
						className={primaryButton}
					>
						{strings.keepPlaying}
					</button>
				</div>
			</div>
		</div>
	);
};

export { LeavePrompt };
