import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import { useSettings } from "../app/settings";
import { focusRing } from "../app/styles";
import {
	useReduceMotionSwitch,
	useReducedMotion,
} from "../app/useReducedMotion";
import type { Language } from "../cards";
import { ChevronDownIcon, GearIcon, GlobeIcon, HouseIcon } from "./look";
import { nativeLanguageNames, settingsStrings } from "./settingsStrings";

/** Controls a click can focus, which keep focus when they close the panel. */
const focusableControl =
	"a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])";

const row = `flex items-center gap-3 min-h-11 px-3 rounded-lg text-[15px] text-ink-100 ${focusRing}`;

const Switch = ({
	label,
	on,
	onChange,
	animate,
}: {
	label: string;
	on: boolean;
	onChange: (on: boolean) => void;
	animate: boolean;
}) => (
	<button
		type="button"
		role="switch"
		aria-checked={on}
		onClick={() => onChange(!on)}
		className={`${row} w-full text-left cursor-pointer hover:bg-coal-800`}
	>
		<span className="flex-1">{label}</span>
		<span
			aria-hidden="true"
			className={`relative shrink-0 box-border w-10 h-6 rounded-xl border ${
				on ? "bg-accent border-accent" : "bg-coal-675 border-coal-500"
			} ${animate ? "transition-colors" : ""}`}
		>
			<span
				className={`absolute top-0.5 size-[18px] rounded-full ${
					on ? "left-[18px] bg-on-accent" : "left-0.5 bg-[#bdb7ad]"
				} ${animate ? "transition-[left,background-color]" : ""}`}
			/>
		</span>
	</button>
);

/**
 * The Settings button at the top right of the Gallery, the Versus setup and
 * the Room's waiting page, with its panel: a link to the start menu, the
 * language and the sound, music and motion switches. Every change is saved
 * and applies at once; the panel stays open so several can be made in one go.
 * It is a group, not an ARIA menu: Tab moves through its controls.
 */
export const SettingsMenu = ({
	language,
	className = "",
}: {
	language: Language;
	/** Places the menu in its header. */
	className?: string;
}) => {
	const strings = settingsStrings[language];
	const settings = useSettings();
	const reduceMotion = useReduceMotionSwitch();
	const animate = !useReducedMotion();
	const [open, setOpen] = useState(false);
	const root = useRef<HTMLDivElement>(null);
	const button = useRef<HTMLButtonElement>(null);
	const panelId = useId();
	const languageId = useId();

	useEffect(() => {
		if (!open) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			setOpen(false);
			button.current?.focus();
		};
		const onPointerDown = (event: PointerEvent) => {
			if (root.current?.contains(event.target as Node)) return;
			setOpen(false);
			// After the browser has moved focus for the click: a click on
			// another control keeps it, any other click gives it to the button.
			setTimeout(() => {
				const focused = document.activeElement;
				if (!focused || !focused.matches(focusableControl)) {
					button.current?.focus();
				}
			});
		};
		document.addEventListener("keydown", onKeyDown);
		document.addEventListener("pointerdown", onPointerDown);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("pointerdown", onPointerDown);
		};
	}, [open]);

	return (
		<div ref={root} data-settings-menu className={`relative ${className}`}>
			<button
				ref={button}
				type="button"
				aria-haspopup="true"
				aria-expanded={open}
				aria-controls={panelId}
				onClick={() => setOpen(!open)}
				className={`inline-flex items-center gap-2 min-h-11 rounded-full border border-coal-550 bg-coal-850 hover:bg-coal-700 px-3.5 sm:py-[11px] sm:px-[18px] font-ui font-medium text-sm sm:text-[15px] text-ink-100 whitespace-nowrap cursor-pointer ${focusRing}`}
			>
				<GearIcon />
				{strings.settings}
				<ChevronDownIcon />
			</button>
			<div
				id={panelId}
				// biome-ignore lint/a11y/useSemanticElements: a popup panel of mixed controls, not a form section; a fieldset's legend and border don't fit it
				role="group"
				aria-label={strings.settings}
				hidden={!open}
				className="absolute right-0 top-[calc(100%+8px)] z-30 w-[min(300px,calc(100vw-40px))] box-border flex-col p-2 rounded-[14px] border border-coal-600 bg-coal-900 shadow-[0_20px_50px_rgba(0,0,0,.7)] font-ui text-left [&:not([hidden])]:flex"
			>
				<Link
					to="/"
					onClick={() => setOpen(false)}
					className={`${row} hover:bg-coal-800`}
				>
					<HouseIcon />
					{strings.initialMenu}
				</Link>
				<div className={row}>
					<label
						htmlFor={languageId}
						className="flex-1 flex items-center gap-3"
					>
						<GlobeIcon />
						{strings.language}
					</label>
					<span className="relative inline-flex items-center">
						<select
							id={languageId}
							value={language}
							onChange={(event) =>
								settings.setLanguage(event.target.value as Language)
							}
							className={`appearance-none h-9 rounded-lg border border-coal-550 bg-coal-800 pl-2.5 pr-[34px] font-ui font-medium text-sm text-ink-100 cursor-pointer ${focusRing}`}
						>
							{nativeLanguageNames.map(([value, name]) => (
								<option key={value} value={value}>
									{name}
								</option>
							))}
						</select>
						<span className="absolute right-3 pointer-events-none flex">
							<ChevronDownIcon />
						</span>
					</span>
				</div>
				<div aria-hidden="true" className="h-px my-1.5 mx-1 bg-coal-700" />
				<Switch
					label={strings.soundEffects}
					on={settings.soundEffects}
					onChange={settings.setSoundEffects}
					animate={animate}
				/>
				<Switch
					label={strings.music}
					on={settings.music}
					onChange={settings.setMusic}
					animate={animate}
				/>
				<Switch
					label={strings.reduceMotion}
					on={reduceMotion.on}
					onChange={reduceMotion.set}
					animate={animate}
				/>
			</div>
		</div>
	);
};
