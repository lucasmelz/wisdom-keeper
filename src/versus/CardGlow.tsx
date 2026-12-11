import { Sparkles } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { themeColor } from "../shared/themeColor";

// A shining glow around a Card on the Versus table: a soft halo fading out
// from its edges, a brighter rim close in, a slow pulse and a few drifting
// sparkles. It is drawn in the Card's own space, just behind its front.

/** A Card before its scale, and how far the halo reaches past its edges. */
const cardWidth = 5;
const cardHeight = 7.5;
const reach = 2.4;
const corner = 0.3;
const haloWidth = cardWidth + 2 * reach;
const haloHeight = cardHeight + 2 * reach;

/** How far a point (in Card units) is outside the Card's rounded corners. */
const outside = (x: number, y: number) => {
	const dx = Math.max(Math.abs(x) - (cardWidth / 2 - corner), 0);
	const dy = Math.max(Math.abs(y) - (cardHeight / 2 - corner), 0);
	return Math.max(Math.hypot(dx, dy) - corner, 0);
};

/**
 * A white picture whose opacity falls from the Card's edge to nothing at
 * `fade` past it, made once per falloff and tinted by the material's colour.
 * Null where there's no 2D canvas (the tests' DOM).
 */
const haloPicture = (fade: number, falloff: number) => {
	const canvas = document.createElement("canvas");
	canvas.width = 128;
	canvas.height = Math.round((128 * haloHeight) / haloWidth);
	const context = canvas.getContext("2d");
	if (!context) return null;
	const image = context.createImageData(canvas.width, canvas.height);
	for (let row = 0; row < canvas.height; row++) {
		for (let column = 0; column < canvas.width; column++) {
			const x = ((column + 0.5) / canvas.width - 0.5) * haloWidth;
			const y = ((row + 0.5) / canvas.height - 0.5) * haloHeight;
			const distance = outside(x, y);
			const left = Math.max(1 - distance / fade, 0);
			const alpha = Math.exp((-falloff * distance) / fade) * left;
			const at = (row * canvas.width + column) * 4;
			image.data.set([255, 255, 255, Math.round(alpha * 255)], at);
		}
	}
	context.putImageData(image, 0, 0);
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
};

let pictures:
	| { halo: THREE.Texture | null; rim: THREE.Texture | null }
	| undefined;
/** The halo and rim pictures, made the first time a Card glows. */
const glowPictures = () => {
	pictures ??= { halo: haloPicture(reach, 1.6), rim: haloPicture(0.8, 1.2) };
	return pictures;
};

type CardGlowProps = {
	/** A theme colour: "accent" for yours, "opponent" for the Computer's. */
	color: "accent" | "opponent";
	/** Still and without sparkles when motion is reduced. */
	reducedMotion: boolean;
	/** How far in front of the Card's centre its front is; the glow sits just behind. */
	depth?: number;
};

const CardGlow = ({ color, reducedMotion, depth = 0.12 }: CardGlowProps) => {
	const { halo, rim } = glowPictures();
	const haloMaterial = useRef<THREE.MeshBasicMaterial>(null);
	const group = useRef<THREE.Group>(null);
	const tint = themeColor(color);

	useFrame(({ clock }) => {
		if (reducedMotion) return;
		const beat = (Math.sin(clock.elapsedTime * 3.2) + 1) / 2;
		if (haloMaterial.current) haloMaterial.current.opacity = 0.75 + 0.25 * beat;
		group.current?.scale.setScalar(1 + 0.04 * beat);
	});

	return (
		<group ref={group} position={[0, 0, depth]}>
			{halo && (
				<mesh>
					<planeGeometry args={[haloWidth, haloHeight]} />
					<meshBasicMaterial
						ref={haloMaterial}
						map={halo}
						color={tint}
						transparent
						opacity={1}
						depthWrite={false}
						toneMapped={false}
						side={THREE.DoubleSide}
					/>
				</mesh>
			)}
			{rim && (
				<mesh position={[0, 0, 0.001]}>
					<planeGeometry args={[haloWidth, haloHeight]} />
					<meshBasicMaterial
						map={rim}
						color={themeColor("ink-50")}
						transparent
						opacity={0.9}
						depthWrite={false}
						toneMapped={false}
						side={THREE.DoubleSide}
					/>
				</mesh>
			)}
			{!reducedMotion && (
				<Sparkles
					count={28}
					scale={[haloWidth, haloHeight, 2]}
					size={9}
					speed={0.6}
					noise={1}
					color={tint}
				/>
			)}
		</group>
	);
};

export { CardGlow };
