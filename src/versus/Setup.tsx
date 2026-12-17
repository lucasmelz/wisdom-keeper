import {
	type CSSProperties,
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { focusRing, titleFontFamily } from "../app/styles";
import type { Language } from "../cards";
import type { Difficulty } from "../engine";
import { SettingsMenu } from "../shared/SettingsMenu";
import { serifFont, uiFont } from "../shared/look";
import { warmGlow } from "./look";
import { versusStrings } from "./strings";

type Opponent = "computer" | "friend";

/** What the setup page chooses, and a rematch keeps. */
type VersusSettings = {
	opponent: Opponent;
	difficulty: Difficulty;
	/** Skips the Computer's human-paced pauses. */
	fast: boolean;
};

const defaultVersusSettings: VersusSettings = {
	opponent: "computer",
	difficulty: "normal",
	fast: false,
};

const opponents: Opponent[] = ["computer", "friend"];
const difficulties: Difficulty[] = ["easy", "normal", "hard"];

const accent = (percent: number) =>
	`color-mix(in srgb, var(--color-accent) ${percent}%, transparent)`;

/** The soft yellow glow of a chosen opponent card. */
const cardGlow = `0 0 16px 4px ${accent(75)}, 0 0 44px 8px ${accent(30)}`;
const cardShadow = "0 26px 40px rgb(0 0 0 / 0.6)";
/** The softer glow of the chosen difficulty. */
const choiceGlow = `0 0 10px 2px ${accent(45)}, 0 0 26px 4px ${accent(16)}`;

const seal: CSSProperties = {
	background:
		"radial-gradient(circle at 38% 32%, var(--color-seal-light) 0%, var(--color-seal) 45%, var(--color-seal-dark) 100%)",
	boxShadow: `0 0 0 6px ${accent(18)}, 0 18px 30px rgb(0 0 0 / 0.6), inset 0 -6px 12px rgb(0 0 0 / 0.25)`,
};

const ComputerIcon = () => (
	<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
		<rect
			x="14"
			y="14"
			width="36"
			height="36"
			rx="6"
			fill="none"
			stroke="currentColor"
			strokeWidth="3"
		/>
		<rect x="24" y="24" width="16" height="16" rx="2" fill="currentColor" />
		<path
			d="M22 6v8M32 6v8M42 6v8M22 50v8M32 50v8M42 50v8M6 22h8M6 32h8M6 42h8M50 22h8M50 32h8M50 42h8"
			stroke="currentColor"
			strokeWidth="3"
			strokeLinecap="round"
		/>
	</svg>
);

const FriendIcon = () => (
	<svg
		width="64"
		height="64"
		viewBox="0 0 64 64"
		aria-hidden="true"
		fill="none"
		stroke="currentColor"
		strokeWidth="3"
	>
		<circle cx="22" cy="22" r="8" />
		<circle cx="44" cy="22" r="8" />
		<path
			d="M8 50c0-9 6-15 14-15s14 6 14 15M30 50c0-9 6-15 14-15s14 6 14 15"
			strokeLinecap="round"
		/>
	</svg>
);

/**
 * How each opponent card is drawn. The Computer's icon is yellow only while
 * it is chosen: yellow means "selected".
 */
const opponentLook: Record<
	Opponent,
	{ fill: string; icon: (checked: boolean) => string; Icon: () => ReactNode }
> = {
	computer: {
		fill: "bg-computer-card",
		icon: (checked) => (checked ? "text-accent" : "text-ink-250"),
		Icon: ComputerIcon,
	},
	friend: {
		fill: "bg-friend-card",
		icon: () => "text-friend-icon",
		Icon: FriendIcon,
	},
};

/**
 * One choice of a radio group. Every choice keeps its place in the Tab
 * order ("Tab moves between choices"); the arrow keys also step through a
 * group, choosing as they go.
 */
const Choice = ({
	field,
	value,
	checked,
	onChoose,
	className,
	style,
	children,
	buttonRef,
}: {
	/** What the choice sets, read back when Enter starts from it. */
	field: "opponent" | "difficulty";
	value: string;
	checked: boolean;
	onChoose: () => void;
	className: string;
	style?: CSSProperties;
	children: ReactNode;
	buttonRef?: (button: HTMLButtonElement | null) => void;
}) => (
	<button
		ref={buttonRef}
		type="button"
		// biome-ignore lint/a11y/useSemanticElements: a card-like button, and unlike a native radio each choice is its own Tab stop
		role="radio"
		aria-checked={checked}
		data-field={field}
		data-value={value}
		onClick={onChoose}
		className={`cursor-pointer ${focusRing} ${className}`}
		style={style}
	>
		{children}
	</button>
);

/** The arrow keys step through a radio group, choosing as they go. */
const arrowStep = <T,>(
	event: KeyboardEvent<HTMLElement>,
	options: readonly T[],
	current: T,
	choose: (option: T) => void,
) => {
	const by =
		event.key === "ArrowRight" || event.key === "ArrowDown"
			? 1
			: event.key === "ArrowLeft" || event.key === "ArrowUp"
				? -1
				: 0;
	if (by === 0) return;
	event.preventDefault();
	const at = options.indexOf(current);
	const next = options[(at + by + options.length) % options.length];
	if (next === undefined) return;
	choose(next);
	const radios =
		event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
	radios[options.indexOf(next)]?.focus();
};

type SetupProps = {
	language: Language;
	/** The choices it opens on: the last ones made, after Change settings. */
	initial: VersusSettings;
	onStart: (settings: VersusSettings) => void;
};

/**
 * `#/versus` before a game: who to play, the Computer's difficulty and pace,
 * and the Start seal. Enter starts from anywhere but the Main Menu link.
 */
const Setup = ({ language, initial, onStart }: SetupProps) => {
	const strings = versusStrings[language];
	const words = strings.setup;
	const [settings, setSettings] = useState(initial);
	const choose = (change: Partial<VersusSettings>) =>
		setSettings((current) => ({ ...current, ...change }));
	const chosenOpponent = useRef<HTMLButtonElement | null>(null);

	useEffect(() => {
		chosenOpponent.current?.focus();
	}, []);

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key !== "Enter") return;
		const target = event.target instanceof Element ? event.target : null;
		// Links and the Settings menu keep Enter for themselves.
		if (target?.closest("a, [data-settings-menu]")) return;
		event.preventDefault();
		// Enter on a choice picks it, then starts.
		const { field, value } =
			target?.closest<HTMLElement>("[data-field]")?.dataset ?? {};
		const next = { ...settings };
		if (field === "opponent") next.opponent = value as Opponent;
		if (field === "difficulty") next.difficulty = value as Difficulty;
		onStart(next);
	};

	const forComputer = settings.opponent === "computer";

	return (
		<div
			onKeyDown={onKeyDown}
			className={`fixed inset-0 overflow-y-auto bg-ground text-ink-100 ${uiFont}`}
			style={warmGlow()}
		>
			<div className="min-h-full flex flex-col items-center px-5 pb-8">
				<header className="self-stretch flex items-center gap-4 py-4.5 sm:px-5">
					<span
						className="text-2xl sm:text-[30px] whitespace-nowrap text-ink-50"
						style={{ fontFamily: titleFontFamily }}
					>
						Wisdom Keeper
					</span>
					<SettingsMenu language={language} className="ml-auto shrink-0" />
				</header>

				<main className="flex flex-col items-center">
					<p className="m-0 text-[13px] uppercase tracking-[0.14em] font-medium text-accent">
						{words.eyebrow}
					</p>
					<h1
						className={`${serifFont} mt-1.5 mb-0 text-[40px] leading-tight text-center font-semibold text-ink-50`}
					>
						{words.title}
					</h1>

					<div
						role="radiogroup"
						aria-label={words.opponent}
						onKeyDown={(event) =>
							arrowStep(event, opponents, settings.opponent, (opponent) =>
								choose({ opponent }),
							)
						}
						className="flex flex-wrap justify-center gap-6 sm:gap-14 mt-6.5 perspective-[1100px]"
					>
						{opponents.map((opponent) => {
							const checked = settings.opponent === opponent;
							const card = words[opponent];
							const { fill, icon, Icon } = opponentLook[opponent];
							return (
								<Choice
									key={opponent}
									field="opponent"
									value={opponent}
									checked={checked}
									onChoose={() => choose({ opponent })}
									buttonRef={(button) => {
										if (checked) chosenOpponent.current = button;
									}}
									className={`w-[min(210px,40vw)] aspect-[7/10] rotate-x-16 rounded-lg flex flex-col items-center justify-center gap-4 p-6 text-ink-50 transition-[box-shadow,opacity] ${fill} ${checked ? "" : "opacity-85"}`}
									style={{
										boxShadow: checked
											? `${cardGlow}, ${cardShadow}`
											: cardShadow,
									}}
								>
									<span className={icon(checked)}>
										<Icon />
									</span>
									<span
										className={`${serifFont} text-[26px] leading-tight text-center font-semibold`}
									>
										{card.name}
									</span>
									<span className="text-sm leading-[1.45] text-center text-ink-250">
										{card.line}
									</span>
								</Choice>
							);
						})}
					</div>

					{forComputer && (
						<div
							role="radiogroup"
							aria-label={words.difficulty}
							onKeyDown={(event) =>
								arrowStep(
									event,
									difficulties,
									settings.difficulty,
									(difficulty) => choose({ difficulty }),
								)
							}
							className="flex flex-wrap justify-center gap-3.5 mt-8.5"
						>
							{difficulties.map((difficulty) => {
								const checked = settings.difficulty === difficulty;
								return (
									<Choice
										key={difficulty}
										field="difficulty"
										value={difficulty}
										checked={checked}
										onChoose={() => choose({ difficulty })}
										className={`w-57.5 text-left px-4.5 py-3.5 rounded-xl border border-coal-600 flex flex-col gap-1 text-ink-100 transition-[box-shadow] ${
											checked ? "bg-accent-wash" : "bg-coal-900"
										}`}
										style={checked ? { boxShadow: choiceGlow } : undefined}
									>
										<span
											className={`text-base font-bold ${checked ? "text-accent" : ""}`}
										>
											{strings.difficulties[difficulty]}
										</span>
										<span
											className={`text-[13px] leading-[1.4] ${checked ? "text-ink-300" : "text-ink-500"}`}
										>
											{words.hints[difficulty]}
										</span>
									</Choice>
								);
							})}
						</div>
					)}

					<div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 mt-5">
						{forComputer && (
							<button
								type="button"
								role="switch"
								aria-checked={settings.fast}
								onClick={() => choose({ fast: !settings.fast })}
								className={`flex items-center gap-3 min-h-11 py-2 text-[15px] text-ink-200 bg-transparent cursor-pointer rounded-lg ${focusRing}`}
							>
								<span
									aria-hidden="true"
									className={`relative inline-block w-11.5 h-6.5 shrink-0 rounded-full border transition-colors ${
										settings.fast
											? "bg-accent border-accent"
											: "bg-coal-650 border-coal-500"
									}`}
								>
									<span
										className={`absolute top-0.5 size-5 rounded-full transition-[left] ${
											settings.fast
												? "left-5.5 bg-on-accent"
												: "left-0.5 bg-ink-400"
										}`}
									/>
								</span>
								{words.fast}
								<span className="text-[13px] text-ink-700">
									{words.fastHint}
								</span>
							</button>
						)}
						<p className="m-0 text-sm text-ink-500">{words.firstRandom}</p>
					</div>

					<button
						type="button"
						aria-label={words.startLabel}
						onClick={() => onStart(settings)}
						className={`mt-7 size-29 rounded-full flex flex-col items-center justify-center gap-0.5 text-on-seal cursor-pointer ${focusRing}`}
						style={seal}
					>
						<span
							aria-hidden="true"
							className={`${serifFont} text-[30px] leading-none`}
						>
							ϕ
						</span>
						<span
							aria-hidden="true"
							className="text-base font-bold tracking-[1px] uppercase"
						>
							{words.start}
						</span>
					</button>
					<p className="mt-2.5 mb-0 text-[13px] text-ink-700">{words.keys}</p>
				</main>
			</div>
		</div>
	);
};

export { Setup, defaultVersusSettings };
export type { Opponent, SetupProps, VersusSettings };
