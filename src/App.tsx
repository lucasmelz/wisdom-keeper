import { useEffect, useMemo, useState } from "react";
import React from "react";
import { useGameState } from "./hooks/useGameState";
import { GameScene } from "./scenes/GameScene";
import { StartScene } from "./scenes/StartScene";

function App() {
	const { scene, setScene, settings } = useGameState();

	const music = useMemo(() => {
		const audio = new Audio("/assets/sounds/openingsong.mp3");
		audio.loop = true;
		return audio;
	}, []);

	// Add effect to control music based on settings
	useEffect(() => {
		if (settings.playMusic) {
			music.play().catch((err) => console.warn("Music play failed:", err));
		} else {
			music.pause();
		}

		// Cleanup on unmount
		return () => {
			music.pause();
			music.currentTime = 0;
		};
	}, [settings.playMusic, music]);

	const startMusic = async () => {
		try {
			if (!settings.playMusic) return; // Respect music setting

			music.volume = 0;
			music.playbackRate = 0.1;
			await music.play();
			setTimeout(() => {
				music.playbackRate = 1;
				music.volume = 1;
			}, 100);
		} catch (err) {
			console.warn("Audio autoplay failed:", err);
		}
	};

	return (
		<main
			className={"w-screen h-screen"}
			style={{
				backgroundImage: 'url("/assets/initial-screen.jpg")',
				backgroundSize: "cover",
				backgroundPosition: "center",
			}}
		>
			{scene === "start" && <StartScene onStart={() => startMusic()} />}
			{scene === "game" && <GameScene />}
		</main>
	);
}

export default App;
