import type { ThreeEvent } from "@react-three/fiber";
import { useDrag } from "@use-gesture/react";
// biome-ignore lint/style/useImportType: <explanation>
import React, {
	useCallback,
	useMemo,
	useRef,
	useState,
	useEffect,
} from "react";
import toast from "react-hot-toast";
import {
	type AnimatedComponent,
	type AnimatedProps,
	animated,
	useSpring,
} from "react-spring";
import { type Group, Vector3 } from "three";
import { useSettings } from "../app/settings";
import {
	centerPosition,
	deckPosition,
	handPosition,
} from "../constants/positions";
import {
	cardDraggingScale,
	cardPresentationScale,
	deckScale,
} from "../constants/scales";
import {
	timeAccelerationToast,
	unfulfilledDependencyToast,
} from "../data/getToasts";
import { useGameState } from "../hooks/useGameState";
import { Card } from "../shared/Card";
import type { CardPhase, CardState } from "../types/types";

interface CarouselConfig {
	position: readonly [number, number, number];
	scale: number;
	rotation: readonly [number, number, number];
}

const AnimatedCard: React.FC<CardState> = ({
	carouselRotation,
	setCarouselRotation,
	drawingSound,
	droppingSound,
	gameOverSound,
	victorySound,
	...cardProps
}: CardState) => {
	const [phase, setPhase] = useState<CardPhase>("deck");
	const [dragPosition, setDragPosition] = useState<[number, number, number]>([
		0, 0, 0,
	]);

	const {
		drawCard,
		handCount,
		deck,
		dragState,
		startDragging,
		stopDragging,
		hoveredSlot,
		slotsRefs,
		placeCardOnBoard,
		placedCards,
		blockDraw,
		setBlockDraw,
		chronology,
		setChronology,
		year,
		setPenaltyPopupState,
		setDecrementYearBy,
		decrementYearBy,
		quizzesLeft,
		dependencies,
		setGameOver,
		setVictory,
	} = useGameState();
	const language = useSettings((settings) => settings.language);
	const soundEffects = useSettings((settings) => settings.soundEffects);

	const cardRef = useRef<Group>(null);

	// Memoized calculations
	const spacing = useMemo(
		() => ({
			min: (2 * Math.PI) / deck.length,
			max: (2 * Math.PI) / 13,
		}),
		[deck.length],
	);

	const screenToWorld = useCallback(
		(x: number, y: number): [number, number, number] => {
			const worldX = (x - window.innerWidth / 2) / 166;
			const worldY = -(y - window.innerHeight / 2) / 166;
			return [worldX, worldY, 1];
		},
		[],
	);

	// Add state for drop position
	const [dropPosition, setDropPosition] = useState<[number, number, number]>([
		0, 0, 0,
	]);

	// Add this computed property to determine if the card is hovering over its slot
	const isHoveringSlot = useMemo(() => {
		return (
			dragState.draggedCard === hoveredSlot && cardProps.name === hoveredSlot
		);
	}, [dragState.draggedCard, hoveredSlot, cardProps.name]);

	// Modify drag bindings to handle dropping
	const dragBindings = useDrag(({ xy: [x, y], first, last, event }) => {
		event.stopPropagation();
		if (phase !== "hand" && phase !== "dragging") return;

		if (first) {
			setPhase("dragging");
			startDragging(cardProps.name);
		}

		setDragPosition(screenToWorld(x, y));

		if (last) {
			if (hoveredSlot === cardProps.name) {
				// If dependencies are not fulfilled, present toast
				const unfulfilledDependencies = dependencies[cardProps.name].filter(
					(c) => !placedCards.includes(c),
				);

				if (
					dependencies[cardProps.name].length &&
					dependencies[cardProps.name].length <= unfulfilledDependencies.length
				) {
					toast.error(
						unfulfilledDependencyToast(language, unfulfilledDependencies),
						{
							style: {
								border: "1px solid #713200",
								padding: "16px",
								color: "#713200",
							},
							iconTheme: {
								primary: "#713200",
								secondary: "#FFFAEE",
							},
						},
					);
					setPhase("hand");
					stopDragging();
					return;
				}
				// Find the slot index and ref
				const slotIndex = Array.from(slotsRefs.keys()).find(
					(index) => slotsRefs.get(index)?.userData.name === hoveredSlot,
				);

				if (slotIndex !== undefined) {
					const slotRef = slotsRefs.get(slotIndex);
					if (slotRef) {
						const slotPosition = new Vector3();
						slotRef.getWorldPosition(slotPosition);
						setDropPosition([slotPosition.x, slotPosition.y, slotPosition.z]);
						setPhase("dropped");
						placeCardOnBoard(slotIndex, cardProps.name);
						if (soundEffects) {
							droppingSound.play().catch(console.error);
						}
						if (placedCards.length === 48) {
							setTimeout(() => {
								setVictory(true);
								if (soundEffects) {
									victorySound.play();
								}
							}, 2000);
						}
					}
				}
			} else {
				setPhase("hand");
			}
			stopDragging();
		}
	});

	// Position calculations
	const getCurrentPosition = useCallback(() => {
		const positions = {
			deck: deckPosition,
			"center-back": centerPosition,
			presenting: centerPosition,
			hand: handPosition,
			dragging: dragPosition,
		};
		return positions[phase];
	}, [phase, dragPosition]);

	const getCardSpacing = useCallback(() => {
		const ratio = handCount / deck.length;
		return spacing.min + (spacing.max - spacing.min) * (1 - ratio);
	}, [handCount, deck.length, spacing]);

	// Modify carousel config to maintain proper scale and rotation for dropped state
	const carouselConfig = useMemo((): CarouselConfig => {
		if (phase === "dropped") {
			return {
				position: dropPosition,
				scale: 1.39,
				rotation: [-Math.PI / 2, 0, 0],
			};
		}

		if (phase === "dragging") {
			return {
				position: dragPosition,
				scale: cardDraggingScale,
				rotation: [0, 0, 0],
			};
		}

		if (phase === "hand" && cardProps.handIndex !== undefined) {
			const radius = 4;
			const cardSpacing = getCardSpacing();
			const idx = cardProps.handIndex;
			const isEven = idx % 2 === 0;
			const direction = isEven ? 1 : -1;
			const angle =
				carouselRotation + Math.ceil(idx / 2) * cardSpacing * direction;

			return {
				position: [
					0.5 + Math.sin(angle) * radius,
					handPosition[1],
					(Math.cos(angle) * radius) / 22,
				],
				scale: deckScale * 1.25 * (1 + Math.cos(angle) * 0.25),
				rotation: [0, 0, 0],
			};
		}

		return {
			position: getCurrentPosition(),
			rotation: [0, 0, 0],
			scale:
				phase === "center-back" || phase === "presenting"
					? cardPresentationScale
					: deckScale,
		};
	}, [
		phase,
		cardProps.handIndex,
		carouselRotation,
		getCardSpacing,
		getCurrentPosition,
		dragPosition,
		dropPosition,
	]);

	// Update spring animation config
	const springConfig = useMemo(
		() => ({
			mass: 1,
			tension: phase === "dropped" ? 120 : 180, // Lower tension for dropped state
			friction: phase === "dropped" ? 30 : 20, // Higher friction for dropped sthtly more friction for drop
		}),
		[phase],
	);

	const { position, scale, rotation } = useSpring({
		...carouselConfig,
		config: springConfig,
		immediate: phase === "dragging",
		onRest: () => {
			if (phase === "center-back") {
				setPhase("presenting");
				drawCard(cardProps.name);
			}
		},
	});

	// Modify the flip animation to keep card face-up when dropped
	const { flipRotation } = useSpring({
		flipRotation: ["hand", "presenting", "dragging", "dropped"].includes(phase)
			? 0
			: Math.PI,
		config: { ...springConfig, friction: 16 },
		onRest: () => {
			if (phase === "presenting") {
				// Time that the card will be in the center of the screen in presentation mode
				setTimeout(() => {
					setPhase("hand");
					setBlockDraw(false);
					setCarouselRotation(0);

					if (year <= 335 && placedCards.length < 49) {
						if (soundEffects) {
							gameOverSound.play();
						}
						setGameOver(true);
						return;
					}

					for (const philosopherBirthYear of Object.keys(chronology)) {
						if (Number(philosopherBirthYear) >= year) {
							const remainingPhilosophers = chronology[
								philosopherBirthYear
							].filter((philosopher) => !placedCards.includes(philosopher));

							if (remainingPhilosophers.length) {
								if (quizzesLeft) {
									setPenaltyPopupState({
										show: true,
										philosophers: remainingPhilosophers,
									});
								} else {
									setDecrementYearBy(
										decrementYearBy + remainingPhilosophers.length,
									);
									toast.error(
										timeAccelerationToast(
											language,
											year,
											remainingPhilosophers,
										),
										{
											style: {
												border: "1px solid #713200",
												padding: "16px",
												color: "#713200",
											},
											iconTheme: {
												primary: "#713200",
												secondary: "#FFFAEE",
											},
											duration: 4000,
										},
									);
								}
							}
							const newChronology = { ...chronology };
							delete newChronology[philosopherBirthYear];
							setChronology(newChronology);
						}
					}
				}, 3000);
			}
		},
	});

	const handleClick = (event: ThreeEvent<MouseEvent>) => {
		if (cardProps.topCard && phase === "deck" && !blockDraw) {
			if (soundEffects) {
				drawingSound.play().catch(console.error);
			}
			setPhase("center-back");
			setBlockDraw(true);
			event.stopPropagation();
		}
	};

	// Add cleanup effect
	useEffect(() => {
		if (phase === "dropped") {
			// Wait for drop animation to complete before cleanup
			const timeout = setTimeout(() => {
				// The card is now represented by the slot, so we can remove this instance
				setPhase("removed");
				setCarouselRotation(0);
			}, 500); // Adjust timing to match your animation duration

			return () => clearTimeout(timeout);
		}
	}, [phase, setCarouselRotation]);

	// Don't render if removed
	if (phase === "removed") {
		return null;
	}

	return (
		<animated.group
			ref={cardRef}
			// One prop per axis: a full `rotation` array would override the
			// flip's `rotation-y` when the card mounts (fiber 9).
			rotation-x={rotation.get()[0]}
			rotation-y={flipRotation}
			rotation-z={rotation.get()[2]}
			// @ts-expect-error: react-spring web types don't model R3F vector props
			position={position}
			scale={scale}
			{...(dragBindings() as AnimatedProps<AnimatedComponent<"group">>)}
		>
			{/* biome-ignore lint/a11y/useKeyWithClickEvents: a 3D group has no keyboard focus */}
			<group
				position={cardProps.position}
				rotation={cardProps.rotation}
				scale={cardProps.scale}
				onClick={handleClick}
			>
				<Card
					title={cardProps.name}
					description={cardProps.description}
					image={cardProps.image}
					background={cardProps.backgroundImage}
					fontColor={cardProps.fontColor}
					highlight={isHoveringSlot}
				/>
			</group>
		</animated.group>
	);
};

export { AnimatedCard };
