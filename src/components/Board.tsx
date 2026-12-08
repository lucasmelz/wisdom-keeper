import { Text, useTexture } from "@react-three/drei";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// biome-ignore lint/style/useImportType:
import React from "react";
import { animated, useSpring } from "react-spring";
import type { Mesh } from "three";
import * as THREE from "three";
import { useSettings } from "../app/settings";
import { getSlots } from "../data/getSlots";
import { useGameState } from "../hooks/useGameState";
import { Card } from "../shared/Card";
import type { Language } from "../types/types";
import AnimatedLine from "./Line";

// Clamp function to keep values within bounds
const clamp = (value: number, min: number, max: number) => {
	return Math.min(Math.max(value, min), max);
};

const SlotMesh: React.FC<{
	pos: [number, number, number];
	name: string;
	backgroundImage: string;
	fontColor: string;
	matchingHover: boolean;
	index: number;
	language: Language;
}> = ({
	pos,
	name,
	backgroundImage,
	fontColor,
	matchingHover,
	index,
	language,
}) => {
	const background = useTexture(backgroundImage);
	const { setSlotRef, boardState, deck, showCardPopup } = useGameState();
	const [isHovering, setIsHovering] = useState(false);

	const setRef = useCallback(
		(node: Mesh | null) => {
			setSlotRef(index, node);
		},
		[index, setSlotRef],
	);

	const placedCardName = boardState[index];
	const placedCard = deck.find((card) => card.name === placedCardName);

	if (placedCard) {
		return (
			<group>
				<group position={pos} rotation={[-Math.PI / 2, 0, 0]} scale={1.39}>
					<Card
						title={placedCard.name}
						description={placedCard.description}
						image={placedCard.image}
						background={backgroundImage}
						fontColor={placedCard.fontColor}
					/>
				</group>

				{/* Hover overlay */}
				{/* biome-ignore lint/a11y/useKeyWithClickEvents: <explanation> */}
				<mesh
					position={[pos[0], pos[1] + 0.18, pos[2]]}
					rotation={[-Math.PI / 2, 0, 0]}
					onPointerOver={() => setIsHovering(true)}
					onPointerOut={() => setIsHovering(false)}
					onClick={() => {
						// Instead of rendering in 3D, set a state in the game store
						showCardPopup(placedCard, backgroundImage);
					}}
				>
					<planeGeometry args={[6.96, 10.42]} />
					<meshBasicMaterial
						color="white"
						transparent
						opacity={isHovering ? 0.5 : 0}
					/>
					{isHovering && (
						<group position={[0, 0, 0.1]}>
							<Text
								position={[0, 0, 0.1]}
								color="black"
								fontSize={1.5}
								anchorX="center"
								anchorY="middle"
							>
								👁️
							</Text>
						</group>
					)}
				</mesh>
			</group>
		);
	}

	return (
		<mesh
			position={pos}
			rotation={[-Math.PI / 2, 0, 0]}
			userData={{ isSlot: true, name }}
			ref={setRef}
		>
			{/* Render a glow effect behind the slot */}
			{matchingHover && (
				<mesh position={[0, 0.01, 0]}>
					{/* Slightly larger plane geometry for the border glow */}
					<planeGeometry args={[7, 10.5]} />
					<meshBasicMaterial color="yellow" transparent opacity={0.5} />
				</mesh>
			)}
			<Text
				scale={[1, 1, 1]}
				color={fontColor}
				font="assets/AguDisplay-Regular.ttf"
				maxWidth={5}
				fontSize={language === "Spanish" ? 0.9 : 1}
				textAlign="center"
			>
				{name}
			</Text>
			<planeGeometry args={[7, 10.5]} />
			<meshStandardMaterial map={background} />
		</mesh>
	);
};

const AnimatedGroup = animated("group");

const Board: React.FC = () => {
	const [boardPosition, setBoardPosition] = useState<[number, number, number]>([
		0, 75, -30,
	]);

	const KEYBOARD_SPEED = 0.5;
	const pressedKeys = useRef<Set<string>>(new Set());
	const { dragState, hoveredSlot, connections } = useGameState();
	const language = useSettings((settings) => settings.language);

	const memoizedSlots = useMemo(() => getSlots(language), [language]);

	// Define board dimensions and boundaries
	const BOARD_WIDTH = 300;
	const BOARD_HEIGHT = 230;

	// Calculate boundaries (half dimensions because the mesh pivot is at the center)
	const BOUNDS = {
		left: -BOARD_WIDTH / 20,
		right: BOARD_WIDTH / 20,
		top: -BOARD_HEIGHT / 3,
		bottom: BOARD_HEIGHT / 3,
	};

	const backgroundTexture = useTexture("assets/papiro.jpg");

	// Spring animation for smooth movement
	const { position } = useSpring({
		position: boardPosition,
		config: {
			mass: 1,
			tension: 280,
			friction: 60,
		},
	});

	const renderSlots = useCallback(
		() =>
			memoizedSlots.map((slot, index) => (
				<SlotMesh
					pos={slot.position}
					matchingHover={
						dragState.draggedCard === hoveredSlot && slot.name === hoveredSlot
					}
					key={slot.name}
					index={index}
					name={slot.name}
					backgroundImage={slot.backgroundImage}
					fontColor={slot.fontColor}
					language={language}
				/>
			)),
		[dragState.draggedCard, hoveredSlot, memoizedSlots, language],
	);

	// Adds keyboard events to window
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			const key = e.key.toLowerCase();
			if (
				[
					"w",
					"a",
					"s",
					"d",
					"arrowup",
					"arrowdown",
					"arrowleft",
					"arrowright",
				].includes(key)
			) {
				pressedKeys.current.add(key);
			}
		};

		const handleKeyUp = (e: KeyboardEvent) => {
			const key = e.key.toLowerCase();
			pressedKeys.current.delete(key);
		};

		window.addEventListener("keydown", handleKeyDown);
		window.addEventListener("keyup", handleKeyUp);

		return () => {
			window.removeEventListener("keydown", handleKeyDown);
			window.removeEventListener("keyup", handleKeyUp);
		};
	}, []);

	// Keep existing keyboard movement update loop
	useEffect(() => {
		const updatePosition = () => {
			setBoardPosition((prev) => {
				let deltaX = 0;
				let deltaY = 0;

				if (
					pressedKeys.current.has("w") ||
					pressedKeys.current.has("arrowup")
				) {
					deltaY -= KEYBOARD_SPEED;
				}
				if (
					pressedKeys.current.has("s") ||
					pressedKeys.current.has("arrowdown")
				) {
					deltaY += KEYBOARD_SPEED;
				}
				if (
					pressedKeys.current.has("a") ||
					pressedKeys.current.has("arrowleft")
				) {
					deltaX += KEYBOARD_SPEED;
				}
				if (
					pressedKeys.current.has("d") ||
					pressedKeys.current.has("arrowright")
				) {
					deltaX -= KEYBOARD_SPEED;
				}

				const newX = clamp(prev[0] + deltaX, BOUNDS.left, BOUNDS.right);
				const newY = clamp(prev[1] + deltaY, BOUNDS.top, BOUNDS.bottom);

				return [newX, newY, prev[2]];
			});
		};

		const animationFrame = requestAnimationFrame(function animate() {
			updatePosition();
			requestAnimationFrame(animate);
		});

		return () => cancelAnimationFrame(animationFrame);
	}, [BOUNDS.bottom, BOUNDS.top, BOUNDS.left, BOUNDS.right]);

	const BoardBase = () => (
		<mesh position={[0, 0, 0]}>
			<boxGeometry args={[BOARD_WIDTH, 1, BOARD_HEIGHT]} />
			<meshStandardMaterial map={backgroundTexture} />
		</mesh>
	);

	return (
		<AnimatedGroup
			// @ts-expect-error: react-spring web types don't model R3F vector props
			position={position}
			rotation={[Math.PI / 2, 0, 0]}
			userData={{ isBoard: true }}
		>
			{renderSlots()}

			{connections.map((c) => (
				<AnimatedLine
					key={`${c.cards[0]}${c.cards[1]}`}
					width={4}
					points={c.points}
					isActive={c.isActive}
				/>
			))}
			<BoardBase />
		</AnimatedGroup>
	);
};

export { Board };
