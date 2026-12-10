import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import type * as THREE from "three";
import type { CardId } from "../cards";
import { Card } from "../shared/Card";
import { useCardDisplay } from "../shared/useCardDisplay";
import { type FrameRateWatch, createFrameRateWatch } from "./frameRate";
import { GalleryLights } from "./lights";

/** The Card's width in world units; the HTML slot it fills sets its scale. */
const cardWidth = 5;
const cardHeight = 7.5;

/**
 * Where a Card's HTML slot sits in the grid's scrolling content, in CSS
 * pixels from the content's top-left corner.
 */
type Slot = { left: number; top: number; width: number };

type GridSceneProps = {
	slots: ReadonlyMap<CardId, Slot>;
	/** The canvas size in CSS pixels. */
	width: number;
	height: number;
	/** The element whose scrolling moves the camera down the grid. */
	scroller: React.RefObject<HTMLElement | null>;
	/** The Card under the pointer or keyboard focus. */
	activeId: CardId | null;
	reducedMotion: boolean;
	/** Stops drawing, while something covers the grid. */
	paused: boolean;
};

/**
 * Keeps the camera over the part of the grid the HTML has scrolled to. One
 * world unit is one CSS pixel, with y pointing up.
 */
const ScrollCamera = ({
	width,
	height,
	scroller,
}: Pick<GridSceneProps, "width" | "height" | "scroller">) => {
	const camera = useThree((state) => state.camera);
	useFrame(() => {
		const top = scroller.current?.scrollTop ?? 0;
		camera.position.x = width / 2;
		camera.position.y = -(top + height / 2);
	});
	return null;
};

/** Calls `onSlow` once the grid has drawn too slowly for a few seconds. */
const FrameRateWatcher = ({
	watch,
	onSlow,
}: { watch: FrameRateWatch; onSlow: () => void }) => {
	useFrame(() => {
		if (watch.frame(performance.now())) onSlow();
	});
	return null;
};

/** A Card on the grid, filling its slot. The active one lifts, tilts and glows. */
const GridCard = ({
	id,
	slot,
	active,
	reducedMotion,
	lowDetail,
	onShown,
}: {
	id: CardId;
	slot: Slot;
	active: boolean;
	reducedMotion: boolean;
	lowDetail: boolean;
	/** Called once the Card's pictures have loaded and it first shows. */
	onShown: () => void;
}) => {
	const display = useCardDisplay(id);
	// biome-ignore lint/correctness/useExhaustiveDependencies: only when the Card first shows
	useEffect(onShown, []);
	const group = useRef<THREE.Group>(null);
	const size = slot.width / cardWidth;

	useFrame((_, delta) => {
		const card = group.current;
		if (!card) return;
		const scale = size * (active && !reducedMotion ? 1.05 : 1);
		const tilt = active && !reducedMotion ? 0.25 : 0;
		const ease = reducedMotion ? 1 : 1 - 0.001 ** delta;
		card.scale.setScalar(card.scale.x + (scale - card.scale.x) * ease);
		card.rotation.y += (tilt - card.rotation.y) * ease;
	});

	return (
		<group
			ref={group}
			scale={size}
			position={[
				slot.left + slot.width / 2,
				-(slot.top + (slot.width * cardHeight) / cardWidth / 2),
				0,
			]}
		>
			<Card {...display} highlight={active} lowDetail={lowDetail} />
		</group>
	);
};

/**
 * The 3D Cards drawn behind the Gallery's HTML grid, each over the slot its
 * HTML button keeps for it. If the grid draws too slowly, as on a slower
 * phone, its Cards turn lighter for the rest of the visit.
 */
const GridScene = ({
	slots,
	width,
	height,
	scroller,
	activeId,
	reducedMotion,
	paused,
}: GridSceneProps) => {
	const [lowDetail, setLowDetail] = useState(false);
	const [watch] = useState(createFrameRateWatch);
	// Frames drawn while new Cards load, or as the grid starts drawing again,
	// don't count against it.
	useEffect(() => {
		if (!paused) watch.restart();
	}, [paused, watch]);
	return (
		<Canvas
			orthographic
			dpr={[1, 2]}
			frameloop={paused ? "never" : "always"}
			camera={{ position: [0, 0, 500], zoom: 1, near: 1, far: 1000 }}
		>
			<ScrollCamera width={width} height={height} scroller={scroller} />
			{!lowDetail && (
				<FrameRateWatcher watch={watch} onSlow={() => setLowDetail(true)} />
			)}
			<GalleryLights />
			{[...slots].map(([id, slot]) => (
				<Suspense key={id} fallback={null}>
					<GridCard
						id={id}
						slot={slot}
						active={id === activeId}
						reducedMotion={reducedMotion}
						lowDetail={lowDetail}
						onShown={watch.restart}
					/>
				</Suspense>
			))}
		</Canvas>
	);
};

export { GridScene };
export type { Slot };
