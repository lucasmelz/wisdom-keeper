import React, { useState } from "react";
import type { FC } from "react";
import { getChronology } from "../data/getChronology";
import { getConnections } from "../data/getConnections";
import { getDependencies } from "../data/getDependencies";
import { getLanguageOptions } from "../data/getLanguageOptions";
import { getQuizzes } from "../data/getQuizzes";
import { getMusicCaption, getSoundsCaption } from "../data/menuTranslations";
import {
	getAudioSettingsCaption,
	getChangeLanguageCaption,
	getGoBackCaption,
	getStartGameCaption,
	getSubtitleCaption,
} from "../data/startSceneTranslations";
import { useGameState } from "../hooks/useGameState";
import { createNewDeck } from "../utils/createNewDeck";

type MenuState = "initial" | "languages" | "audio";

export const StartScene: FC<{ onStart: () => void }> = ({ onStart }) => {
	const {
		setScene,
		isReady,
		setIsReady,
		language,
		setLanguage,
		setNewDeck,
		setDependencies,
		setChronology,
		setConnections,
		setQuizzes,
		settings,
		setSettings,
	} = useGameState(); // Add settings to destructuring
	const [menuState, setMenuState] = useState<MenuState>("initial");

	if (!isReady) {
		return (
			// biome-ignore lint/a11y/useKeyWithClickEvents:
			<div
				className="w-screen h-screen flex flex-col items-center justify-center cursor-pointer"
				onClick={() => {
					setIsReady(true);
					onStart();
				}}
				style={{
					backgroundImage: 'url("/assets/initial-screen.jpg")',
					backgroundSize: "cover",
					backgroundPosition: "center",
				}}
			>
				<div
					className="text-white text-4xl font-bold"
					style={{
						textShadow:
							"2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000",
					}}
				>
					Click to Start
				</div>
			</div>
		);
	}

	return (
		<div
			className="w-screen h-screen flex flex-col items-center"
			style={{
				backgroundImage: 'url("/assets/initial-screen.jpg")',
				backgroundSize: "cover",
				backgroundPosition: "center",
			}}
		>
			<div className="text-center text-white mt-[30vh] mb-12">
				<h1
					className="text-7xl mb-4"
					style={{
						textShadow:
							"2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000",
						fontFamily: "AguDisplay, sans-serif",
					}}
				>
					Wisdom Keeper
				</h1>
				<h2
					className="text-3xl"
					style={{
						textShadow:
							"2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000",
						fontFamily: "AguDisplay, sans-serif",
					}}
				>
					{getSubtitleCaption(language)}
				</h2>
			</div>

			{menuState === "initial" && (
				<div className="flex flex-col gap-4 w-64">
					<button
						type="button"
						onClick={() => setScene("game")}
						className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 px-6 rounded-lg transition-colors cursor-pointer"
					>
						{getStartGameCaption(language)}
					</button>
					<button
						type="button"
						onClick={() => setMenuState("audio")}
						className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 px-6 rounded-lg transition-colors cursor-pointer"
					>
						{getAudioSettingsCaption(language)}
					</button>
					<button
						type="button"
						onClick={() => setMenuState("languages")}
						className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 px-6 rounded-lg transition-colors cursor-pointer"
					>
						{getChangeLanguageCaption(language)}
					</button>
				</div>
			)}

			{menuState === "languages" && (
				<div className="flex flex-col gap-4 w-64">
					{getLanguageOptions(language).map((l) => (
						<button
							type="button"
							key={l.id}
							onClick={() => {
								setLanguage(l.id);
								setMenuState("initial");
								setNewDeck(createNewDeck(l.id));
								setDependencies(getDependencies(l.id));
								setChronology(getChronology(l.id));
								setConnections(getConnections(l.id));
								setQuizzes(getQuizzes(l.id));
							}}
							className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 px-6 rounded-lg transition-colors cursor-pointer"
						>
							{l.value}
						</button>
					))}
					<button
						type="button"
						onClick={() => {
							setMenuState("initial");
						}}
						className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 px-6 rounded-lg transition-colors cursor-pointer"
					>
						{getGoBackCaption(language)}
					</button>
				</div>
			)}

			{menuState === "audio" && (
				<div className="flex flex-col gap-4 w-64">
					<button
						type="button"
						onClick={() =>
							setSettings({
								...settings,
								playMusic: !settings.playMusic,
							})
						}
						className="bg-amber-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
					>
						<div className="flex justify-center gap-5 items-center text-white">
							<span>{getMusicCaption(language)}</span>
							<div
								className={`relative inline-block w-10 h-6 rounded-full transition-colors duration-300 cursor-pointer ${
									settings.playMusic ? "bg-amber-600" : "bg-amber-600/60"
								}`}
							>
								<div
									className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${
										settings.playMusic ? "translate-x-4" : "translate-x-0"
									}`}
								/>
							</div>
						</div>
					</button>
					<button
						type="button"
						onClick={() =>
							setSettings({
								...settings,
								playSoundEffects: !settings.playSoundEffects,
							})
						}
						className="bg-amber-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
					>
						<div className="flex justify-center gap-3 items-center text-white">
							<span>{getSoundsCaption(language)}</span>
							<div
								className={`relative inline-block w-10 h-6 rounded-full transition-colors duration-300 cursor-pointer ${
									settings.playSoundEffects ? "bg-amber-600" : "bg-amber-600/60"
								}`}
							>
								<div
									className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${
										settings.playSoundEffects
											? "translate-x-4"
											: "translate-x-0"
									}`}
								/>
							</div>
						</div>
					</button>
					<button
						type="button"
						onClick={() => {
							setMenuState("initial");
						}}
						className="bg-amber-700 hover:bg-amber-600 text-white font-bold py-3 px-6 rounded-lg transition-colors cursor-pointer"
					>
						{getGoBackCaption(language)}
					</button>
				</div>
			)}

			<footer
				className="text-2xl absolute bottom-4 text-white flex flex-col justify-center items-center gap-2"
				style={{
					textShadow:
						"2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000",
				}}
			>
				<nav>
					<ul className="flex gap-2">
						<li className="hover:scale-110 transition-transform duration-300">
							<a href="https://github.com/lucasmelz/">
								<img src="github.png" alt="GitHub" className="h-10" />
							</a>
						</li>
						<li className="hover:scale-110 transition-transform duration-300">
							<a href="https://www.youtube.com/channel/UCOUtUtQTlehO2UyWdBqQMOw">
								<img src="youtube.png" alt="Youtube" className="h-10" />
							</a>
						</li>
						<li className="hover:scale-110 transition-transform duration-300">
							<a href="https://www.linkedin.com/in/lucas-werle-melz">
								<img src="linkedin.png" alt="Linkedin" className="h-10" />
							</a>
						</li>
					</ul>
				</nav>
				<a
					href="https://buymeacoffee.com/lucaswmelz"
					className="flex items-center justify-center gap-2 hover:scale-105 transition-transform duration-300"
				>
					Support this game: buy me a coffee.
					<img
						src="buymeacoffee.png"
						alt="Buy me a coffee"
						className="h-10 rounded-2xl"
					/>
				</a>
			</footer>
		</div>
	);
};
