import { Line, Text, useTexture } from "@react-three/drei";
import {
	Canvas,
	type ThreeEvent,
	useFrame,
	useThree,
} from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { type CardId, type Language, cards, themeOf } from "../cards";
import { type GameEvent, type PlayerView, otherSeat } from "../engine";
import { Card } from "../shared/Card";
import { uiFont } from "../shared/look";
import { themeColor } from "../shared/themeColor";
import { useCardDisplay } from "../shared/useCardDisplay";
import {
	type Outline,
	type Place,
	type TableLayout,
	type Vec3,
	agoraSlot,
	deck,
	faceDown,
	labelAnchors,
	opponentHandCentre,
	tableLayout,
	tableScale,
} from "./layout";
import { keyLabel } from "./look";
import { versusStrings } from "./strings";

// The Versus table in 3D: a fixed perspective camera over the table, the
// Computer's Hand and Area at the far side, the Deck and the Agora in the
// middle, your Area in front and your Hand fanned at the bottom. Cards fly
// from place to place, or jump there when motion is reduced. Clicks and
// hovers go to the game store; the keys are handled by the HTML around it.

/** The size of every Card before its scale. */
const cardWidth = 5;
const cardHeight = 7.5;
/** How long a hover rests on a Card, or a press holds it, to enlarge it. */
const enlargeDelay = 450;
/** How long an enlarged Card waits to go back once the pointer leaves it. */
const putBackDelay = 80;

type TableSceneProps = {
	language: Language;
	view: PlayerView;
	events: GameEvent[];
	selected: CardId | null;
	/** The Agora slot the Computer is taking from, while its Card glows. */
	computerTakes: number | null;
	/** True while your input is taken: your turn, nothing under way. */
	yourMove: boolean;
	reducedMotion: boolean;
	onDeck: () => void;
	onAgora: (slot: number) => void;
	onHand: (card: CardId) => void;
	onArea: () => void;
	onEnlarge: (card: CardId | null) => void;
};

const toQuaternion = (rotation: Place["rotation"]) =>
	new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));

/** Moves a group towards its place each frame: a flight, or a jump. */
const useFlight = (place: Place, from: Place, reducedMotion: boolean) => {
	const group = useRef<THREE.Group>(null);
	const started = useRef(false);
	const target = useMemo(
		() => ({
			position: new THREE.Vector3(...place.position),
			quaternion: toQuaternion(place.rotation),
			scale: place.scale,
		}),
		[place],
	);
	useFrame((_, delta) => {
		const node = group.current;
		if (!node) return;
		if (!started.current) {
			started.current = true;
			const start = reducedMotion ? place : from;
			node.position.set(...start.position);
			node.quaternion.copy(toQuaternion(start.rotation));
			node.scale.setScalar(start.scale);
		}
		if (reducedMotion) {
			node.position.copy(target.position);
			node.quaternion.copy(target.quaternion);
			node.scale.setScalar(target.scale);
			return;
		}
		const ease = 1 - 0.0004 ** delta;
		node.position.lerp(target.position, ease);
		node.quaternion.slerp(target.quaternion, ease);
		node.scale.setScalar(
			THREE.MathUtils.lerp(node.scale.x, target.scale, ease),
		);
	});
	return group;
};

/**
 * Hover (with a mouse) or press and hold (any pointer) to enlarge a face-up
 * Card. A hold that enlarged swallows the click that ends it. Moving between
 * the Card's own parts reports an out and an over at once, so putting the
 * Card back waits a moment for an over that follows.
 */
const useEnlargeGestures = (
	id: CardId,
	onEnlarge: (card: CardId | null) => void,
) => {
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const shown = useRef(false);
	const held = useRef(false);
	useEffect(() => () => clearTimeout(timer.current), []);
	const after = (ms: number, run: () => void) => {
		clearTimeout(timer.current);
		timer.current = setTimeout(run, ms);
	};
	/** Enlarges the Card after a moment; a hold also swallows its click. */
	const show = (byHold: boolean) =>
		after(enlargeDelay, () => {
			shown.current = true;
			held.current = byHold;
			onEnlarge(id);
		});
	const putBack = () =>
		after(putBackDelay, () => {
			if (shown.current) onEnlarge(null);
			shown.current = false;
		});
	return {
		onPointerOver: (event: ThreeEvent<PointerEvent>) => {
			event.stopPropagation();
			if (shown.current) clearTimeout(timer.current);
			else if (event.pointerType === "mouse") show(false);
		},
		onPointerOut: () => putBack(),
		onPointerDown: (event: ThreeEvent<PointerEvent>) => {
			event.stopPropagation();
			held.current = false;
			if (event.pointerType !== "mouse") show(true);
		},
		onPointerUp: (event: ThreeEvent<PointerEvent>) => {
			if (event.pointerType !== "mouse") putBack();
		},
		/** True when the click ends a hold that enlarged the Card. */
		swallowClick: () => {
			const swallow = held.current;
			held.current = false;
			return swallow;
		},
	};
};

type TableCardProps = {
	id: CardId;
	place: Place;
	from: Place;
	glow: "accent" | "opponent" | null;
	reducedMotion: boolean;
	onClick?: () => void;
	onEnlarge: (card: CardId | null) => void;
};

const TableCard = ({
	id,
	place,
	from,
	glow,
	reducedMotion,
	onClick,
	onEnlarge,
}: TableCardProps) => {
	const display = useCardDisplay(id);
	const group = useFlight(place, from, reducedMotion);
	const { swallowClick, ...gestures } = useEnlargeGestures(id, onEnlarge);
	return (
		<group
			ref={group}
			{...gestures}
			onClick={(event) => {
				event.stopPropagation();
				if (swallowClick()) return;
				onClick?.();
			}}
		>
			<Card
				{...display}
				highlight={glow !== null}
				highlightColor={glow ? themeColor(glow) : undefined}
			/>
		</group>
	);
};

/**
 * A Card's back alone: near-black with a light ϕ. Like a Card's own back it
 * faces away (−z), so it lies face down in the same place.
 */
const CardBack = () => (
	<group rotation={[0, Math.PI, 0]}>
		<mesh position={[0, 0, 0.12]}>
			<planeGeometry args={[cardWidth, cardHeight]} />
			<meshStandardMaterial
				color={themeColor("coal-950")}
				roughness={0.8}
				side={THREE.DoubleSide}
			/>
		</mesh>
		<Text
			position={[0, 0.3, 0.13]}
			fontSize={2}
			color={themeColor("ink-200")}
			fontWeight={700}
		>
			ϕ
		</Text>
	</group>
);

const FlyingBack = ({
	place,
	from,
	reducedMotion,
}: {
	place: Place;
	from: Place;
	reducedMotion: boolean;
}) => {
	const group = useFlight(place, from, reducedMotion);
	return (
		<group ref={group}>
			<CardBack />
		</group>
	);
};

/** The face-down Deck, as thick as the Cards left in it. */
const Deck = ({
	count,
	onClick,
}: {
	count: number;
	onClick: () => void;
}) => {
	if (count === 0) return null;
	const thickness = 0.012 * count;
	const [x, , z] = deck.position;
	return (
		// A 3D object: D draws from the Deck.
		// biome-ignore lint/a11y/useKeyWithClickEvents: see above
		<group
			onClick={(event) => {
				event.stopPropagation();
				onClick();
			}}
		>
			<mesh position={[x, thickness / 2, z]}>
				<boxGeometry
					args={[cardWidth * tableScale, thickness, cardHeight * tableScale]}
				/>
				<meshStandardMaterial color={themeColor("coal-900")} />
			</mesh>
			<group
				position={[x, thickness + 0.005, z]}
				rotation={faceDown}
				scale={tableScale}
			>
				<CardBack />
			</group>
		</group>
	);
};

/** Your Area's outline: dashed yellow while a lifted Card can go there. */
const AreaTarget = ({
	outline,
	active,
	onClick,
}: {
	outline: Outline;
	active: boolean;
	onClick: () => void;
}) => {
	const [x, , z] = outline.centre;
	const halfW = outline.width / 2;
	const halfD = outline.depth / 2;
	const corners: Vec3[] = [
		[x - halfW, 0.01, z - halfD],
		[x + halfW, 0.01, z - halfD],
		[x + halfW, 0.01, z + halfD],
		[x - halfW, 0.01, z + halfD],
		[x - halfW, 0.01, z - halfD],
	];
	return (
		<group>
			{/* A 3D object: Enter plays the lifted Card. */}
			{/* biome-ignore lint/a11y/useKeyWithClickEvents: see above */}
			<mesh
				position={[x, 0, z]}
				rotation={[-Math.PI / 2, 0, 0]}
				onClick={(event) => {
					if (!active) return;
					event.stopPropagation();
					onClick();
				}}
			>
				<planeGeometry args={[outline.width, outline.depth]} />
				<meshBasicMaterial
					color={themeColor("accent")}
					transparent
					opacity={active ? 0.04 : 0}
					depthWrite={false}
				/>
			</mesh>
			{active && (
				<Line
					points={corners}
					color={themeColor("accent")}
					lineWidth={2}
					dashed
					dashSize={0.25}
					gapSize={0.15}
					transparent
					opacity={0.6}
				/>
			)}
		</group>
	);
};

/** Keeps the camera on the table, pulled back on narrower windows. */
const CameraRig = () => {
	const { camera, size } = useThree();
	useEffect(() => {
		const aspect = size.width / Math.max(1, size.height);
		const back = Math.max(1, 1.6 / aspect);
		camera.position.set(0, 14.5 * back, 11.5 * back);
		camera.lookAt(0, 0, -1);
		camera.updateProjectionMatrix();
	}, [camera, size]);
	return null;
};

/** An HTML label pinned to a point on the table. */
type TableLabel = {
	id: string;
	at: Vec3;
	/** Centred on its point, or ending there (a label to the left of a thing). */
	align: "centre" | "end";
	className: string;
	content: React.ReactNode;
};

/**
 * Pins each label's HTML element to its point on the table, every frame, so
 * the labels follow the camera. Kept outside drei's <Html>, which loses its
 * content under @react-three/fiber 9.
 */
const LabelPins = ({
	labels,
	elements,
}: {
	labels: TableLabel[];
	elements: React.RefObject<Map<string, HTMLElement>>;
}) => {
	const point = useMemo(() => new THREE.Vector3(), []);
	useFrame(({ camera, size }) => {
		for (const label of labels) {
			const element = elements.current.get(label.id);
			if (!element) continue;
			point.set(...label.at).project(camera);
			const x = ((point.x + 1) / 2) * size.width;
			const y = ((1 - point.y) / 2) * size.height;
			const shift = label.align === "end" ? "-100%" : "-50%";
			element.style.transform = `translate(${x}px, ${y}px) translate(${shift}, -50%)`;
			element.style.visibility = "visible";
		}
	});
	return null;
};

/** Where a Card that has just appeared flies in from. */
const arrivesFrom = (
	id: CardId,
	view: PlayerView,
	events: GameEvent[],
): Place => {
	const opponent = otherSeat(view.seat);
	const fromOpponent = events.some(
		(event) =>
			(event.kind === "play" || event.kind === "discard") &&
			event.seat === opponent &&
			event.card === id,
	);
	return fromOpponent ? opponentHandCentre : deck;
};

/** Where a back newly in the Computer's Hand flies in from. */
const backArrivesFrom = (events: GameEvent[], view: PlayerView): Place => {
	const draw = events.find(
		(event) => event.kind === "draw" && event.seat !== view.seat,
	);
	return draw?.kind === "draw" && draw.from.kind === "agora"
		? agoraSlot(draw.from.slot)
		: deck;
};

const TableContents = ({
	layout,
	labels,
	labelElements,
	view,
	events,
	selected,
	computerTakes,
	yourMove,
	reducedMotion,
	onDeck,
	onAgora,
	onHand,
	onArea,
	onEnlarge,
}: Omit<TableSceneProps, "language"> & {
	layout: TableLayout;
	labels: TableLabel[];
	labelElements: React.RefObject<Map<string, HTMLElement>>;
}) => {
	// Each Card's first place, kept so it never jumps when it re-renders.
	const arrivals = useRef(new Map<CardId, Place>());
	const backArrivals = useRef<Place[]>([]);

	const glowOf = (id: CardId): TableCardProps["glow"] => {
		if (id === selected) return "accent";
		if (computerTakes !== null && view.agora[computerTakes] === id)
			return "opponent";
		return null;
	};
	const clickOf = (id: CardId): (() => void) | undefined => {
		if (!yourMove) return undefined;
		const slot = view.agora.indexOf(id);
		if (slot !== -1) return () => onAgora(slot);
		if (view.hand.includes(id)) return () => onHand(id);
		return undefined;
	};

	const ids = [...layout.cards.keys()];
	for (const id of ids) {
		if (!arrivals.current.has(id))
			arrivals.current.set(id, arrivesFrom(id, view, events));
	}
	// A Card that went out of sight, into the Computer's Hand, flies in from
	// wherever it comes back from.
	for (const id of arrivals.current.keys()) {
		if (!layout.cards.has(id)) arrivals.current.delete(id);
	}
	const backs = layout.opponentHand.map((place, index) => {
		if (!backArrivals.current[index])
			backArrivals.current[index] = backArrivesFrom(events, view);
		return { place, from: backArrivals.current[index] ?? deck };
	});
	backArrivals.current.length = layout.opponentHand.length;

	return (
		<>
			<ambientLight intensity={1.6} />
			<directionalLight position={[4, 12, 8]} intensity={1.3} />
			<LabelPins labels={labels} elements={labelElements} />
			<AreaTarget
				outline={layout.areas.you}
				active={yourMove && view.step === "play" && selected !== null}
				onClick={onArea}
			/>
			<Suspense fallback={null}>
				<Deck count={view.deckSize} onClick={() => yourMove && onDeck()} />
			</Suspense>
			{ids.map((id) => {
				const place = layout.cards.get(id);
				if (!place) return null;
				const onClick = clickOf(id);
				return (
					// One boundary per Card: a Card still loading its picture
					// must not hide the others while it waits.
					<Suspense key={id} fallback={null}>
						<TableCard
							id={id}
							place={place}
							from={arrivals.current.get(id) ?? deck}
							glow={glowOf(id)}
							reducedMotion={reducedMotion}
							onEnlarge={onEnlarge}
							{...(onClick ? { onClick } : {})}
						/>
					</Suspense>
				);
			})}
			<Suspense fallback={null}>
				{backs.map(({ place, from }, index) => (
					<FlyingBack
						// Hidden Cards have no ids: the backs are just counted.
						// biome-ignore lint/suspicious/noArrayIndexKey: see above
						key={index}
						place={place}
						from={from}
						reducedMotion={reducedMotion}
					/>
				))}
			</Suspense>
		</>
	);
};

/** The table's HTML labels for one view: the Deck count, the Agora keys… */
const tableLabels = (
	language: Language,
	view: PlayerView,
	layout: TableLayout,
): TableLabel[] => {
	const strings = versusStrings[language];
	const caps = "text-xs uppercase tracking-[0.12em]";
	const areaLabel = (outline: Outline): Vec3 => [
		outline.centre[0] - outline.width / 2 - 0.3,
		0,
		outline.centre[2] - outline.depth / 2 + 0.55,
	];
	const labels: TableLabel[] = [
		{
			id: "deck",
			at: labelAnchors.deck,
			align: "centre",
			className: "text-[13px] text-ink-300",
			content: strings.deckLeft(view.deckSize),
		},
		{
			id: "agora",
			at: labelAnchors.agora,
			align: "centre",
			className: `${caps} text-ink-600`,
			content: strings.agora,
		},
		{
			id: "your-area",
			at: areaLabel(layout.areas.you),
			align: "end",
			className: `${caps} text-accent`,
			content: strings.yourArea,
		},
		{
			id: "computer-area",
			at: areaLabel(layout.areas.opponent),
			align: "end",
			className: `${caps} text-opponent`,
			content: strings.computerArea,
		},
	];
	view.agora.forEach((id, slot) => {
		if (id !== null)
			labels.push({
				id: `agora-${slot}`,
				at: labelAnchors.agoraKey(slot),
				align: "centre",
				className: keyLabel,
				content: slot + 1,
			});
	});
	if (view.discards.length > 0)
		labels.push({
			id: "discards",
			at: labelAnchors.discards,
			align: "centre",
			className: "text-[13px] text-ink-300",
			content: strings.discards,
		});
	return labels;
};

/**
 * Starts loading every Card's pictures, so a Card drawn or played later
 * shows at once instead of waiting for them.
 */
const preloadCardPictures = () => {
	const urls = new Set<string>();
	for (const card of cards) {
		urls.add(card.picture);
		const background = themeOf(card.id)?.background;
		if (background) urls.add(background);
	}
	for (const url of urls) useTexture.preload(url);
};

/** The 3D table, with its HTML labels over it. */
const TableScene = ({ language, ...props }: TableSceneProps) => {
	// After the first Cards have had their turn to load, so the table opens
	// as fast as before.
	useEffect(() => {
		const timer = setTimeout(preloadCardPictures, 2000);
		return () => clearTimeout(timer);
	}, []);
	const layout = useMemo(
		() => tableLayout(props.view, props.selected),
		[props.view, props.selected],
	);
	const labels = tableLabels(language, props.view, layout);
	const labelElements = useRef(new Map<string, HTMLElement>());
	return (
		<div className="relative w-full h-full">
			{/* A near plane of 2 keeps a Card's back from showing through its front. */}
			<Canvas
				dpr={[1, 2]}
				camera={{ fov: 42, near: 2, far: 80, position: [0, 14.5, 11.5] }}
				onPointerMissed={() => props.onEnlarge(null)}
			>
				<CameraRig />
				<TableContents
					{...props}
					layout={layout}
					labels={labels}
					labelElements={labelElements}
				/>
			</Canvas>
			{labels.map((label) => (
				<div
					key={label.id}
					ref={(element) => {
						if (element) labelElements.current.set(label.id, element);
						else labelElements.current.delete(label.id);
					}}
					className={`${uiFont} absolute left-0 top-0 whitespace-nowrap pointer-events-none select-none invisible ${label.className}`}
				>
					{label.content}
				</div>
			))}
		</div>
	);
};

export { TableScene };
export type { TableSceneProps };
