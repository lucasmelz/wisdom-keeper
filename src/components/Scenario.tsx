import { Environment, useEnvironment, useFBX } from "@react-three/drei";
import React, { useState } from "react";
import { animated, useChain, useSpring, useSpringRef } from "react-spring";
import * as THREE from "three";
import { useGameState } from "../hooks/useGameState";
import { useNormalizedCoordinates } from "../hooks/useNormalizedCoordinates";
import { Card } from "../shared/Card";

const AnimatedGroup = animated("group");

const Scenario = () => {
	const model = useFBX("assets/scenario.fbx");
	const { normalizedToWorld, worldToNormalized } = useNormalizedCoordinates();

	const { deck } = useGameState();

	const envMap = useEnvironment({
		files: "assets/rogland_moonlit_night_8k.hdr",
	});

	// Convert your existing position to the normalized coordinate system
	const modelPosition = normalizedToWorld(
		new THREE.Vector3(-9500, -8000, -7000),
	);

	const [isExpanded, setIsExpanded] = useState(false);

	// Create refs for both animations
	const flipRef = useSpringRef();
	const transformRef = useSpringRef();

	// First animation: card flip
	const flipAnimation = useSpring({
		ref: flipRef,
		rotation: isExpanded ? 0 : Math.PI,
		config: {
			mass: 1,
			tension: 180,
			friction: 12,
			duration: 300,
		},
	});

	const initialPositionCard = normalizedToWorld(new THREE.Vector3(-15, -5, 5));

	// Second animation: position and scale
	const transformAnimation = useSpring({
		ref: transformRef,
		position: isExpanded
			? normalizedToWorld(new THREE.Vector3(0, 0, 0))
			: initialPositionCard,
		scale: isExpanded ? 0.6 : 0.25,
		config: {
			mass: 1,
			tension: 180,
			friction: 12,
			duration: 500,
		},
	});

	// Chain the animations: flip first, then transform
	useChain(
		isExpanded
			? [flipRef, transformRef] // When expanding
			: [transformRef, flipRef], // When collapsing
		[0, 0.5], // Start second animation halfway through first
	);

	const handleCardClick = () => {
		setIsExpanded(!isExpanded);
	};

	return (
		<>
			<ambientLight intensity={2} />
			<primitive
				object={model}
				position={modelPosition}
				rotation={[Math.PI, Math.PI / 4.8, Math.PI * 1.01]}
				scale={10}
			/>
			<AnimatedGroup
				rotation-y={flipAnimation.rotation}
				// @ts-ignore: Spring type is Vector3 Type (Typescript return error on position)
				position={transformAnimation.position}
				scale={transformAnimation.scale}
			>
				{/* biome-ignore lint/a11y/useKeyWithClickEvents: a 3D group has no keyboard focus */}
				<group
					position={initialPositionCard}
					rotation={[Math.PI, Math.PI / 1.42, Math.PI]}
					onClick={handleCardClick}
				>
					<Card
						title={deck[0].name}
						description={deck[0].description}
						image={deck[0].image}
						background={deck[0].backgroundImage}
						fontColor={deck[0].fontColor}
					/>
				</group>
			</AnimatedGroup>

			<Environment preset="sunset" background map={envMap} />
		</>
	);
};

export { Scenario };
