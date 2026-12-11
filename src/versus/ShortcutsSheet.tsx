import { useEffect, useId, useRef } from "react";
import type { Language } from "../cards";
import { CloseIcon, roundButton, serifFont } from "../shared/look";
import { keyLabel, popup } from "./look";
import { versusStrings } from "./strings";

/** The "?" sheet: one row per keyboard shortcut. */
const ShortcutsSheet = ({
	language,
	onClose,
}: {
	language: Language;
	onClose: () => void;
}) => {
	const strings = versusStrings[language].shortcuts;
	const titleId = useId();
	const close = useRef<HTMLButtonElement>(null);
	// Focus moves into the sheet, and back to where it was on closing.
	useEffect(() => {
		const before = document.activeElement;
		close.current?.focus();
		return () => {
			if (before instanceof HTMLElement) before.focus();
		};
	}, []);

	return (
		<dialog
			open
			aria-modal="true"
			aria-labelledby={titleId}
			onKeyDown={(event) => {
				if (event.key === "Escape") {
					event.stopPropagation();
					onClose();
				}
			}}
			className={`${popup} static m-0 max-w-none max-h-none text-ink-100 w-165 gap-4`}
		>
			<div className="flex items-center">
				<h2
					id={titleId}
					className={`${serifFont} m-0 text-[26px] font-semibold text-ink-50`}
				>
					{strings.title}
				</h2>
				<button
					ref={close}
					type="button"
					aria-label={strings.close}
					onClick={onClose}
					className={`${roundButton} ml-auto`}
				>
					<CloseIcon />
				</button>
			</div>
			<ul className="grid grid-cols-2 gap-x-7 gap-y-2.5 m-0 p-0 list-none">
				{strings.keys.map(([key, what]) => (
					<li key={key}>
						<dl className="flex items-center gap-3 m-0 text-[15px] text-ink-200">
							<dt
								className={`${keyLabel} min-w-11 text-[13px] text-ink-50 bg-coal-800`}
							>
								{key}
							</dt>
							<dd className="m-0">{what}</dd>
						</dl>
					</li>
				))}
			</ul>
		</dialog>
	);
};

export { ShortcutsSheet };
