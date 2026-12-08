import { RoundedBox, Text, useTexture } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import React from "react";
import * as THREE from "three";

interface CardProps {
	title: string;
	description: string;
	imagePath: string;
	position?: [number, number, number];
	rotation?: [number, number, number];
	scale?: number;
	fontColor?: string;
	backgroundImage?: string;
	onClick?: ((event: ThreeEvent<MouseEvent>) => void) | undefined;
	isHoveringSlot?: boolean;
}

function Card({
	title,
	description,
	imagePath,
	position = [0, 0, 0],
	rotation = [0, 0, 0],
	scale,
	fontColor = "white",
	backgroundImage,
	onClick,
	isHoveringSlot = false,
}: CardProps) {
	const texture = useTexture(imagePath);
	const backgroundTexture = backgroundImage
		? useTexture(backgroundImage)
		: useTexture("/assets/backgrounds/pythagoreanBackground.jpg");

	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents: <explanation>
		<group
			position={position}
			rotation={rotation}
			scale={scale}
			onClick={onClick}
		>
			{/* Glowing border - only shows when hovering over correct slot */}
			{isHoveringSlot && (
				<group position={[0, 0, 0.124]}>
					<RoundedBox args={[5.2, 7.7, 0.001]} radius={0}>
						<meshStandardMaterial
							color="#FFD700"
							emissive="#FFD700"
							emissiveIntensity={2}
							toneMapped={false}
							transparent={true}
							opacity={0.8}
						/>
					</RoundedBox>
				</group>
			)}

			{/* Front of card */}
			<group position={[0, 0, 0.125]}>
				<RoundedBox args={[5, 7.5, 0.00001]} radius={0.00001}>
					<meshLambertMaterial
						map={backgroundTexture}
						transparent={false}
						side={THREE.FrontSide}
					/>
				</RoundedBox>

				{/* Front face content */}
				<group position={[0, 0, 0.001]}>
					<Text
						position={[0, 3.1, 0]}
						fontSize={0.4}
						color={fontColor}
						fontWeight={600}
						maxWidth={4}
						textAlign="center"
						font="/assets/AguDisplay-Regular.ttf"
					>
						{title}
					</Text>

					<mesh position={[0, 1.1, 0]}>
						<planeGeometry args={[3.6, 2.7]} />
						<meshBasicMaterial
							map={texture}
							transparent={true}
							side={THREE.FrontSide}
						/>
					</mesh>

					<Text
						position={[0, -1.8, 0]}
						fontSize={0.35}
						maxWidth={4.2}
						textAlign="center"
						color={fontColor}
						fontWeight={500}
						font="/assets/DMSans_36pt-Regular.ttf"
					>
						{description}
					</Text>
				</group>
			</group>

			{/* Back of card */}
			<group position={[0, 0, 0.12]} rotation={[0, Math.PI, 0]}>
				<RoundedBox args={[5, 7.5, 0.0001]} radius={0.00001}>
					<meshStandardMaterial
						color="#000000"
						side={THREE.FrontSide}
						transparent={false}
						opacity={1}
						metalness={0.1}
						roughness={0.8}
					/>
				</RoundedBox>

				<Text
					position={[0, 0.3125, 0.001]}
					fontSize={2}
					color="white"
					fontWeight={700}
					textAlign="center"
				>
					ϕ
				</Text>
			</group>
		</group>
	);
}

export default Card;
