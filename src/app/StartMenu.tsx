import { type CSSProperties, type ReactNode, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useShell } from "./AppLayout";
import { hostNewRoom } from "./roomId";
import { languages, useSettings } from "./settings";
import { shellStrings } from "./strings";
import { focusRing, menuButton, titleFontFamily } from "./styles";
import { useReduceMotionSwitch } from "./useReducedMotion";

const outlined: CSSProperties = {
	textShadow:
		"2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000",
};

const titleFont: CSSProperties = {
	...outlined,
	fontFamily: titleFontFamily,
};

type MenuState = "initial" | "languages" | "settings";

const Toggle = ({
	label,
	on,
	onChange,
}: {
	label: string;
	on: boolean;
	onChange: (on: boolean) => void;
}) => (
	<button
		type="button"
		role="switch"
		aria-checked={on}
		onClick={() => onChange(!on)}
		className={`bg-amber-700 text-white font-bold py-3 px-6 rounded-lg transition-colors cursor-pointer ${focusRing}`}
	>
		<span className="flex justify-center gap-5 items-center text-white">
			<span>{label}</span>
			<span
				aria-hidden="true"
				className={`relative inline-block w-10 h-6 rounded-full transition-colors duration-300 ${
					on ? "bg-amber-600" : "bg-amber-600/60"
				}`}
			>
				<span
					className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${
						on ? "translate-x-4" : "translate-x-0"
					}`}
				/>
			</span>
		</span>
	</button>
);

const Footer = ({ supportText }: { supportText: string }) => (
	<footer
		className="text-2xl absolute bottom-4 text-white flex flex-col justify-center items-center gap-2"
		style={outlined}
	>
		<nav>
			<ul className="flex gap-2">
				<li className="hover:scale-110 transition-transform duration-300">
					<a href="https://github.com/lucasmelz/" className={focusRing}>
						<img src="github.png" alt="GitHub" className="h-10" />
					</a>
				</li>
				<li className="hover:scale-110 transition-transform duration-300">
					<a
						href="https://www.youtube.com/channel/UCOUtUtQTlehO2UyWdBqQMOw"
						className={focusRing}
					>
						<img src="youtube.png" alt="Youtube" className="h-10" />
					</a>
				</li>
				<li className="hover:scale-110 transition-transform duration-300">
					<a
						href="https://www.linkedin.com/in/lucas-werle-melz"
						className={focusRing}
					>
						<img src="linkedin.png" alt="Linkedin" className="h-10" />
					</a>
				</li>
			</ul>
		</nav>
		<a
			href="https://buymeacoffee.com/lucaswmelz"
			className={`flex items-center justify-center gap-2 hover:scale-105 transition-transform duration-300 ${focusRing}`}
		>
			{supportText}
			<img
				src="buymeacoffee.png"
				alt="Buy me a coffee"
				className="h-10 rounded-2xl"
			/>
		</a>
	</footer>
);

const MenuColumn = ({ children }: { children: ReactNode }) => (
	<div className="flex flex-col gap-4 w-64">{children}</div>
);

/** The start menu at `#/`: every mode, plus the language and settings menus. */
const StartMenu = ({
	showUnfinishedModes,
}: {
	showUnfinishedModes: boolean;
}) => {
	const { started, start } = useShell();
	const navigate = useNavigate();
	const settings = useSettings();
	const strings = shellStrings[settings.language];
	const reduceMotion = useReduceMotionSwitch();
	const [menuState, setMenuState] = useState<MenuState>("initial");

	if (!started) {
		return (
			<div className="w-screen h-screen flex flex-col items-center justify-center">
				<button
					type="button"
					onClick={start}
					className={`text-white text-4xl font-bold cursor-pointer p-4 rounded-lg ${focusRing}`}
					style={outlined}
				>
					{strings.clickToStart}
				</button>
			</div>
		);
	}

	return (
		<div className="w-screen h-screen flex flex-col items-center justify-center">
			<div className="text-center text-white mb-12">
				<h1 className="text-7xl mb-4" style={titleFont}>
					Wisdom Keeper
				</h1>
				<p className="text-3xl" style={titleFont}>
					{strings.subtitle}
				</p>
			</div>

			{menuState === "initial" && (
				<MenuColumn>
					<Link to="/historic" className={menuButton}>
						{showUnfinishedModes ? strings.historicMode : strings.startGame}
					</Link>
					{showUnfinishedModes && (
						<>
							<Link to="/versus" className={menuButton}>
								{strings.versusComputer}
							</Link>
							<button
								type="button"
								onClick={() => navigate(`/room/${hostNewRoom()}`)}
								className={menuButton}
							>
								{strings.playOnline}
							</button>
							<Link to="/gallery" className={menuButton}>
								{strings.gallery}
							</Link>
						</>
					)}
					<button
						type="button"
						onClick={() => setMenuState("settings")}
						className={menuButton}
					>
						{strings.settings}
					</button>
					<button
						type="button"
						onClick={() => setMenuState("languages")}
						className={menuButton}
					>
						{strings.changeLanguage}
					</button>
				</MenuColumn>
			)}

			{menuState === "languages" && (
				<MenuColumn>
					{languages.map((language) => (
						<button
							type="button"
							key={language}
							onClick={() => {
								settings.setLanguage(language);
								setMenuState("initial");
							}}
							className={menuButton}
						>
							{strings.languageNames[language]}
						</button>
					))}
					<button
						type="button"
						onClick={() => setMenuState("initial")}
						className={menuButton}
					>
						{strings.goBack}
					</button>
				</MenuColumn>
			)}

			{menuState === "settings" && (
				<MenuColumn>
					<Toggle
						label={strings.music}
						on={settings.music}
						onChange={settings.setMusic}
					/>
					<Toggle
						label={strings.sounds}
						on={settings.soundEffects}
						onChange={settings.setSoundEffects}
					/>
					<Toggle
						label={strings.reduceMotion}
						on={reduceMotion.on}
						onChange={reduceMotion.set}
					/>
					<button
						type="button"
						onClick={() => setMenuState("initial")}
						className={menuButton}
					>
						{strings.goBack}
					</button>
				</MenuColumn>
			)}

			<Footer supportText={strings.supportThisGame} />
		</div>
	);
};

export { StartMenu };
