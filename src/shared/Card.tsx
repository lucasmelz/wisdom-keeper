import { RoundedBox, Text, useTexture } from "@react-three/drei";
import type { ReactNode } from "react";
import * as THREE from "three";
import type { CardDisplay } from "./cardDisplay";

// A Card in 3D, drawn the same way in every mode. It only draws: place,
// scale and handle clicks on it from a group around it.

type CardProps = CardDisplay & {
	/** Draws a glow around the Card. */
	highlight?: boolean;
	/** The glow's colour; golden unless set. */
	highlightColor?: string;
	/**
	 * Draws a lighter Card, for many at once: the front's background, title
	 * and picture, without the description or the back.
	 */
	lowDetail?: boolean;
	/** Drawn with the Card, so it moves, turns and scales with it. */
	children?: ReactNode;
};

function Card({
	title,
	description,
	image,
	background,
	fontColor = "white",
	highlight = false,
	highlightColor = "#FFD700",
	lowDetail = false,
	children,
}: CardProps) {
	const imageTexture = useTexture(image);
	const backgroundTexture = useTexture(background);

	return (
		<group>
			{highlight && (
				<group position={[0, 0, 0.124]}>
					<RoundedBox args={[5.2, 7.7, 0.001]} radius={0}>
						<meshStandardMaterial
							color={highlightColor}
							emissive={highlightColor}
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
						font="assets/AguDisplay-Regular.ttf"
					>
						{title}
					</Text>

					<mesh position={[0, 1.1, 0]}>
						<planeGeometry args={[3.6, 2.7]} />
						<meshBasicMaterial
							map={imageTexture}
							transparent={true}
							side={THREE.FrontSide}
						/>
					</mesh>

					{!lowDetail && (
						<Text
							position={[0, -1.8, 0]}
							fontSize={0.35}
							maxWidth={4.2}
							textAlign="center"
							color={fontColor}
							fontWeight={500}
							font="assets/DMSans_36pt-Regular.ttf"
						>
							{description}
						</Text>
					)}
				</group>
			</group>

			{/* Back of card */}
			{!lowDetail && (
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
			)}

			{children}
		</group>
	);
}

export { Card };
export type { CardProps };
