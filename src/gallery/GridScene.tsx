import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useRef } from "react";
import type * as THREE from "three";
import type { CardId } from "../cards";
import { Card } from "../shared/Card";
import { useCardDisplay } from "../shared/useCardDisplay";
import { cardPosition, cell } from "./layout";
import { GalleryLights } from "./lights";

type GridSceneProps = {
	order: readonly CardId[];
	columns: number;
	/** The canvas size in CSS pixels. */
	width: number;
	height: number;
	/** The element whose scrolling moves the camera down the grid. */
	scroller: React.RefObject<HTMLElement | null>;
	/** The Card under the pointer or keyboard focus. */
	activeId: CardId | null;
	reducedMotion: boolean;
};

/** Keeps the camera over the part of the grid the HTML has scrolled to. */
const ScrollCamera = ({
	zoom,
	height,
	scroller,
}: Pick<GridSceneProps, "height" | "scroller"> & { zoom: number }) => {
	const camera = useThree((state) => state.camera);
	useFrame(() => {
		if (camera.zoom !== zoom) {
			camera.zoom = zoom;
			camera.updateProjectionMatrix();
		}
		const top = scroller.current?.scrollTop ?? 0;
		camera.position.y = -(top + height / 2) / zoom;
	});
	return null;
};

/** A Card on the grid. The active one lifts, tilts and glows. */
const GridCard = ({
	id,
	position: [x, y],
	active,
	reducedMotion,
}: {
	id: CardId;
	position: [number, number];
	active: boolean;
	reducedMotion: boolean;
}) => {
	const display = useCardDisplay(id);
	const group = useRef<THREE.Group>(null);

	useFrame((_, delta) => {
		const card = group.current;
		if (!card) return;
		const scale = active && !reducedMotion ? 1.06 : 1;
		const tilt = active && !reducedMotion ? 0.25 : 0;
		const ease = reducedMotion ? 1 : 1 - 0.001 ** delta;
		card.scale.setScalar(card.scale.x + (scale - card.scale.x) * ease);
		card.rotation.y += (tilt - card.rotation.y) * ease;
	});

	return (
		<group ref={group} position={[x, y, 0]}>
			<Card {...display} highlight={active} />
		</group>
	);
};

/**
 * The 3D grid drawn behind the Gallery's HTML grid, one cell per Card, with
 * an orthographic camera scaled so the cells match the HTML ones.
 */
export const GridScene = ({
	order,
	columns,
	width,
	height,
	scroller,
	activeId,
	reducedMotion,
}: GridSceneProps) => {
	const zoom = width / (columns * cell.width);

	return (
		<Canvas
			orthographic
			dpr={[1, 2]}
			camera={{ position: [0, 0, 50], zoom, near: 1, far: 100 }}
		>
			<ScrollCamera zoom={zoom} height={height} scroller={scroller} />
			<GalleryLights />
			{order.map((id, index) => (
				<Suspense key={id} fallback={null}>
					<GridCard
						id={id}
						position={cardPosition(index, columns)}
						active={id === activeId}
						reducedMotion={reducedMotion}
					/>
				</Suspense>
			))}
		</Canvas>
	);
};
