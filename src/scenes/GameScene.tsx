import { OrbitControls } from "@react-three/drei";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import {
	Suspense,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import type { WheelEvent } from "react";
import React from "react";
import { Toaster } from "react-hot-toast";
import { useNavigate } from "react-router";
import { Vector3 } from "three";
import { leavingGame } from "../app/LeaveGameGuard";
import { useSettings } from "../app/settings";
import { AnimatedCard } from "../components/AnimatedCard";
import { Board } from "../components/Board";
import { CardPopupOverlay } from "../components/CardPopupOverlay";
import { GameOver } from "../components/GameOver";
import { Loader, SceneReady, SceneSuspended } from "../components/Loader";
import { PenaltyPopup } from "../components/PenaltyPopup";
import RaycasterHandler from "../components/RaycasterHandler";
import { RulesPopup } from "../components/RulesPopup";
import { Triangle } from "../components/Triangle";
import { Victory } from "../components/Victory";
import { YearsChangeIndicator } from "../components/YearsDiffAnimation";
import {
	getExitCaption,
	getMusicCaption,
	getSoundsCaption,
} from "../data/menuTranslations";
import { useGameState } from "../hooks/useGameState";

const vertices1 = [
	new Vector3(-4.75, -2, 0),
	new Vector3(-4.5, -2.15, 0),
	new Vector3(-4.5, -1.85, 0),
];

const vertices2 = [
	new Vector3(5.85, -2, 0),
	new Vector3(5.6, -2.15, 0),
	new Vector3(5.6, -1.85, 0),
];

export const GameScene = () => {
	const {
		deck,
		handCount,
		year,
		penaltyPopupState,
		isGameLoading,
		setIsGameLoading,
		hasSeenRules,
		setHasSeenRules,
		gameOver,
		victory,
	} = useGameState();
	const { language, music, setMusic, soundEffects, setSoundEffects } =
		useSettings();
	const navigate = useNavigate();

	const [carouselRotation, setCarouselRotation] = useState(0);
	const rotationInterval = useRef<number | null>(null);
	const ROTATION_SPEED = 0.05; // Adjust this value to control rotation speed

	const [isMenuOpen, setIsMenuOpen] = useState(false);
	// True while the Canvas Suspense fallback is showing (3D assets loading).
	const [isSceneSuspended, setIsSceneSuspended] = useState(false);
	const markSceneLoaded = useCallback(
		() => setIsGameLoading(false),
		[setIsGameLoading],
	);
	const menuRef = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				menuRef.current &&
				!menuRef.current.contains(event.target as Node) &&
				buttonRef.current &&
				!buttonRef.current.contains(event.target as Node)
			) {
				setIsMenuOpen(false);
			}
		};
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, []);

	const handleCanvasWheel = useCallback(
		(event: WheelEvent) => {
			// Only handle scroll if we have cards in hand
			if (deck.some((card) => card.phase === "hand")) {
				const scrollSensitivity = 0.001;
				const rotationDelta = event.deltaX * scrollSensitivity;
				setCarouselRotation((prev) => prev + rotationDelta);
			}
		},
		[deck],
	);

	const startRotation = useCallback(
		(e: ThreeEvent<PointerEvent>, direction: "left" | "right") => {
			e.stopPropagation();

			// Clear any existing interval first
			if (rotationInterval.current) {
				window.clearInterval(rotationInterval.current);
			}

			rotationInterval.current = window.setInterval(() => {
				setCarouselRotation(
					(prev) =>
						prev + (direction === "left" ? -ROTATION_SPEED : ROTATION_SPEED),
				);
			}, 16); // approximately 60fps
		},
		[],
	);

	const stopRotation = useCallback(() => {
		if (rotationInterval.current) {
			window.clearInterval(rotationInterval.current);
			rotationInterval.current = null;
		}
	}, []);

	// Clean up interval on unmount
	useEffect(() => {
		return () => {
			if (rotationInterval.current) {
				window.clearInterval(rotationInterval.current);
			}
		};
	}, []);

	const bceCaption = useMemo(() => {
		switch (language) {
			case "English":
				return "BCE";
			default:
				return "AEC";
		}
	}, [language]);

	return (
		<div style={{ width: "100vw", height: "100vh" }}>
			<div className="absolute top-2 left-2 z-10">
				{!isGameLoading && (
					<div className="flex gap-3 items-center">
						<div className="font-semibold font-sans text-white text-3xl w-40 flex bg-[#713200]/65 items-center justify-center rounded-xl">
							{year} {bceCaption}
						</div>
						<YearsChangeIndicator />
					</div>
				)}
			</div>

			{/* Hamburger Menu */}
			{!isGameLoading && (
				<div className="absolute top-2 right-4 z-20 font-sans" ref={menuRef}>
					<button
						type="button"
						ref={buttonRef}
						onClick={() => setIsMenuOpen(!isMenuOpen)}
						className="p-3 bg-[#713200]/65 hover:bg-[#713200]/75 rounded-full transition-colors cursor-pointer"
					>
						<div className="space-y-1">
							<div className="w-6 h-0.5 bg-white" />
							<div className="w-6 h-0.5 bg-white" />
							<div className="w-6 h-0.5 bg-white" />
						</div>
					</button>

					{isMenuOpen && (
						<div className="absolute right-0 mt-2 w-34 bg-[#713200]/90 rounded-lg shadow-xl overflow-hidden">
							<button
								type="button"
								onClick={() => navigate("/", { state: leavingGame })}
								className="w-full px-4 py-3 text-white hover:bg-[#964708]/90 text-sm font-medium text-center transition-colors cursor-pointer"
							>
								{getExitCaption(language)}
							</button>
							<button
								type="button"
								onClick={() => setSoundEffects(!soundEffects)}
								className="w-full px-4 py-3 hover:bg-[#964708]/90 transition-colors"
							>
								<div className="flex justify-between items-center text-sm font-medium text-white">
									<span>{getSoundsCaption(language)}</span>
									<div
										className={`relative inline-block w-10 h-6 rounded-full transition-colors duration-300 cursor-pointer ${
											soundEffects ? "bg-amber-600" : "bg-amber-600/60"
										}`}
									>
										<div
											className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${
												soundEffects
													? "translate-x-4" // Moves 1rem (16px) to the right
													: "translate-x-0"
											}`}
										/>
									</div>
								</div>
							</button>
							<button
								type="button"
								onClick={() => setMusic(!music)}
								className="w-full px-4 py-3 hover:bg-[#964708]/90 transition-colors"
							>
								<div className="flex justify-between items-center text-sm font-medium text-white">
									<span>{getMusicCaption(language)}</span>
									<div
										className={`relative inline-block w-10 h-6 rounded-full transition-colors duration-300 cursor-pointer ${
											music ? "bg-amber-600" : "bg-amber-600/60"
										}`}
									>
										<div
											className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${
												music ? "translate-x-4" : "translate-x-0"
											}`}
										/>
									</div>
								</div>
							</button>
						</div>
					)}
				</div>
			)}

			{penaltyPopupState.show && <PenaltyPopup />}

			{!hasSeenRules && !isGameLoading && (
				<RulesPopup onClosePopup={() => setHasSeenRules(true)} />
			)}

			{gameOver && <GameOver />}

			{victory && <Victory />}

			<CardPopupOverlay />

			<Toaster />
			{isSceneSuspended && <Loader />}
			<Canvas onWheel={handleCanvasWheel} gl={{ antialias: true, alpha: true }}>
				{/* <OrbitControls /> */}
				<ambientLight intensity={3.8} />

				<Suspense
					fallback={<SceneSuspended onSuspendedChange={setIsSceneSuspended} />}
				>
					<SceneReady onReady={markSceneLoaded} />
					<RaycasterHandler />

					<Board />

					{handCount >= 3 && (
						<>
							<Triangle
								vertices={vertices1}
								onPointerDown={(e) => startRotation(e, "left")}
								onPointerUp={stopRotation}
							/>
							<Triangle
								vertices={vertices2}
								onPointerDown={(e) => startRotation(e, "right")}
								onPointerUp={stopRotation}
							/>
						</>
					)}

					{deck.map((card) => (
						<AnimatedCard
							key={card.name}
							{...card}
							droppingSound={card.droppingSound}
							drawingSound={card.drawingSound}
							carouselRotation={carouselRotation}
							setCarouselRotation={setCarouselRotation}
						/>
					))}
				</Suspense>
			</Canvas>
		</div>
	);
};
