import { type ComponentType, useEffect, useId, useRef } from "react";
import { type BlockerFunction, useBlocker } from "react-router";
import { useSettings } from "./settings";
import { shellStrings } from "./strings";
import { focusRing } from "./styles";

/**
 * Navigation state for a game's own exit (its Exit or Main menu button),
 * which leaves without asking.
 */
const leavingGame = { leavingGame: true } as const;

const isLeavingOnPurpose = (state: unknown) =>
	typeof state === "object" &&
	state !== null &&
	(state as { leavingGame?: unknown }).leavingGame === true;

/** What a "Leave this game?" prompt is given: leave, or stay. */
type LeavePromptProps = {
	onLeave: () => void;
	onStay: () => void;
};

/**
 * A game route renders this to ask "Leave this game?" before any navigation
 * away from it, the browser's Back button included, while `when` is true.
 * A mode can pass its own `Prompt` in its own look; it must be an
 * alertdialog that stays on Escape.
 */
const LeaveGameGuard = ({
	when,
	Prompt = LeavePrompt,
	onLeave,
	onStay,
}: {
	when: boolean;
	Prompt?: ComponentType<LeavePromptProps>;
	/** Runs on Leave, before the navigation goes on: a Room tells its opponent. */
	onLeave?: () => void;
	/** Runs on Keep playing (or Escape), once the prompt has closed. */
	onStay?: () => void;
}) => {
	const shouldBlock: BlockerFunction = ({ currentLocation, nextLocation }) =>
		when &&
		currentLocation.pathname !== nextLocation.pathname &&
		!isLeavingOnPurpose(nextLocation.state);
	const blocker = useBlocker(shouldBlock);

	if (blocker.state !== "blocked") return null;
	return (
		<Prompt
			onLeave={() => {
				onLeave?.();
				blocker.proceed();
			}}
			onStay={() => {
				blocker.reset();
				onStay?.();
			}}
		/>
	);
};

/** The prompt in Historic mode's look, on its parchment. */
const LeavePrompt = ({ onLeave, onStay }: LeavePromptProps) => {
	const strings = shellStrings[useSettings((settings) => settings.language)];
	const titleId = useId();
	const bodyId = useId();
	const stayRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		stayRef.current?.focus();
	}, []);

	return (
		// Above every game overlay (they use z-50), so it is never hidden.
		<div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100]">
			<div
				role="alertdialog"
				aria-modal="true"
				aria-labelledby={titleId}
				aria-describedby={bodyId}
				onKeyDown={(event) => {
					if (event.key === "Escape") onStay();
				}}
				className="p-6 rounded-lg max-w-md bg-cover text-black flex flex-col items-center gap-4"
				style={{ backgroundImage: 'url("assets/popupbackground.jpeg")' }}
			>
				<h2 id={titleId} className="text-3xl font-semibold">
					{strings.leaveTitle}
				</h2>
				<p id={bodyId} className="text-xl text-center">
					{strings.leaveBody}
				</p>
				<div className="flex gap-4">
					<button
						type="button"
						ref={stayRef}
						onClick={onStay}
						className={`px-4 py-2 rounded font-semibold bg-amber-700 hover:bg-amber-600 text-white cursor-pointer ${focusRing}`}
					>
						{strings.keepPlaying}
					</button>
					<button
						type="button"
						onClick={onLeave}
						className={`px-4 py-2 rounded font-semibold bg-blue-700 hover:bg-blue-600 text-white cursor-pointer ${focusRing}`}
					>
						{strings.leave}
					</button>
				</div>
			</div>
		</div>
	);
};

export { LeaveGameGuard, leavingGame };
export type { LeavePromptProps };
