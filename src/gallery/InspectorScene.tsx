import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useRef } from "react";
import type * as THREE from "three";
import type { CardId } from "../cards";
import { Card } from "../shared/Card";
import { useCardDisplay } from "../shared/useCardDisplay";
import { GalleryLights } from "./lights";

/** How the inspected Card should be turned, in radians. */
type Pose = { x: number; y: number };

type InspectedCardProps = {
	id: CardId;
	/** The pose the inspector sets; the Card eases into it. */
	pose: React.RefObject<Pose>;
	reducedMotion: boolean;
	/** How far the Card leans to one side at rest, in radians. */
	lean?: number;
};

const SpinningCard = ({
	id,
	pose,
	reducedMotion,
	lean = 0,
}: InspectedCardProps) => {
	const display = useCardDisplay(id);
	const group = useRef<THREE.Group>(null);
	// A new Card swings in from the side, unless motion is reduced.
	const turned = useRef<Pose>({ x: 0, y: reducedMotion ? 0 : -Math.PI / 2 });

	useFrame((state, delta) => {
		const card = group.current;
		if (!card) return;
		const target = pose.current;
		const ease = reducedMotion ? 1 : 1 - 0.0008 ** delta;
		turned.current.x += (target.x - turned.current.x) * ease;
		turned.current.y += (target.y - turned.current.y) * ease;
		card.rotation.set(turned.current.x, turned.current.y + lean, 0);
		card.position.y = reducedMotion
			? 0
			: Math.sin(state.clock.elapsedTime * 1.2) * 0.08;
	});

	return (
		<group ref={group}>
			<Card {...display} />
		</group>
	);
};

/** The inspected Card in 3D, turned to the pose the inspector sets. */
const InspectorScene = ({
	id,
	pose,
	reducedMotion,
	lean,
}: InspectedCardProps) => (
	// A near plane of 2 keeps the Card's back from showing through its front.
	<Canvas
		dpr={[1, 2]}
		camera={{ position: [0, 0, 14], fov: 40, near: 2, far: 50 }}
	>
		<GalleryLights />
		<Suspense fallback={null}>
			<SpinningCard
				key={id}
				id={id}
				pose={pose}
				reducedMotion={reducedMotion}
				lean={lean}
			/>
		</Suspense>
	</Canvas>
);

export { InspectorScene };
export type { Pose };
