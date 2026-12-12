import { Text, useTexture } from "@react-three/drei";
import {
	Canvas,
	type ThreeEvent,
	useFrame,
	useThree,
} from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { type CardId, type Language, cards, themeOf } from "../cards";
import {
	type GameEvent,
	type PlayerView,
	type Seat,
	otherSeat,
	pointsIfPlayed,
} from "../engine";
import { Card } from "../shared/Card";
import { uiFont } from "../shared/look";
import { themeColor } from "../shared/themeColor";
import { useCardDisplay } from "../shared/useCardDisplay";
import { CardGlow } from "./CardGlow";
import { CombinationBanner } from "./CombinationBanner";
import {
	type Anchors,
	CombinationLine,
	cornerAnchor,
	cornerOf,
	markAnchor,
	markOf,
	partnerOf,
} from "./CombinationLine";
import { type DragSource, type Formed, discarding } from "./computerGame";
import {
	type DropZone,
	type Outline,
	type Place,
	type TableLayout,
	type Vec3,
	agoraSlot,
	deck,
	dropZoneAt,
	faceDown,
	labelAnchors,
	opponentHandCentre,
	tableLayout,
	tableScale,
} from "./layout";
import { floatingPoints, keyLabel, pointsBadge } from "./look";
import { cardName } from "./reasons";
import { versusStrings } from "./strings";

// The Versus table in 3D: a fixed perspective camera over the table, the
// Computer's Hand and Area at the far side, the Deck and the Agora in the
// middle, your Area in front and your Hand fanned at the bottom. Cards fly
// from place to place, or jump there when motion is reduced. Clicks, drags
// and hovers go to the game store; the keys are handled by the HTML around
// it.

/** The size of every Card before its scale. */
const cardWidth = 5;
const cardHeight = 7.5;
/** How long a hover rests on a Card, or a press holds it, to enlarge it. */
const enlargeDelay = 1000;
/** How long an enlarged Card waits to go back once the pointer leaves it. */
const putBackDelay = 80;
/** How far a press moves, in CSS pixels, before it becomes a drag. */
const dragThreshold = 6;
/**
 * A dragged Card rides this high over the table, tipped towards you, and
 * rises as it nears you so it passes in front of your standing Hand.
 */
const dragHeight = 0.6;
const dragHeightAt = (z: number) =>
	dragHeight + THREE.MathUtils.clamp((z - 3.5) * 0.7, 0, 1.8);
const dragRotation: Vec3 = [-1.25, 0, 0];
const dragScale = 0.27;

/** The most room a School column's label takes across the table. */
const columnLabelWidth = 1.8;

type TableSceneProps = {
	language: Language;
	view: PlayerView;
	events: GameEvent[];
	selected: CardId | null;
	/** The face-up Card shown enlarged, if any. */
	enlarged: CardId | null;
	/** The Agora slot the Computer is taking from, while its Card glows. */
	computerTakes: number | null;
	/** The Combinations just formed, by either side, while they are shown. */
	formed: Formed | null;
	/** True while your input is taken: your turn, nothing under way. */
	yourMove: boolean;
	reducedMotion: boolean;
	onDeck: () => void;
	onAgora: (slot: number) => void;
	onHand: (card: CardId) => void;
	onArea: () => void;
	onEnlarge: (card: CardId | null) => void;
	/** Where a drag can land now; null when it can't be dragged. */
	dropTarget: (source: DragSource) => DropZone | null;
	/** Drops a drag on a zone, and says whether it made a move. */
	onDrop: (source: DragSource, zone: DropZone | null) => boolean;
};

const toQuaternion = (rotation: Place["rotation"]) =>
	new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));

const dragQuaternion = toQuaternion(dragRotation);
/** The same tip for a Card dragged face down: its back towards you. */
const dragBackQuaternion = toQuaternion([Math.PI + dragRotation[0], 0, 0]);

/** Where a Card is, how it is turned and how big it is, in three.js terms. */
type Pose = {
	position: THREE.Vector3;
	quaternion: THREE.Quaternion;
	scale: number;
};

const samePose = (a: Pose, b: Pose) =>
	a.position.equals(b.position) &&
	a.quaternion.equals(b.quaternion) &&
	a.scale === b.scale;

/** One flight: from where a Card was to its place, over a set time. */
type Flight = {
	from: Pose;
	to: Pose;
	/** Seconds flown so far, and the whole flight's length. */
	elapsed: number;
	duration: number;
	/** How high the flight arcs over the table at its middle. */
	arc: number;
};

/** Slow out, slow in. */
const easeInOut = (t: number) =>
	t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** Longer flights take longer: a lift is quick, the Deck to your Hand ~0.7 s. */
const flightTime = (distance: number) =>
	THREE.MathUtils.clamp(0.25 + distance * 0.06, 0.25, 0.9);

/**
 * Moves a group to its place: a timed, eased flight with a little arc, or a
 * jump when motion is reduced. While it follows a point (a drag), it rides
 * over that point instead, and flies on from wherever it was let go.
 */
const useFlight = (
	place: Place,
	from: Place,
	reducedMotion: boolean,
	follow: THREE.Vector3 | null = null,
	followQuaternion: THREE.Quaternion = dragQuaternion,
) => {
	const group = useRef<THREE.Group>(null);
	const started = useRef(false);
	const flight = useRef<Flight | null>(null);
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
			const to = follow
				? { position: follow, quaternion: followQuaternion, scale: dragScale }
				: target;
			node.position.copy(to.position);
			node.quaternion.copy(to.quaternion);
			node.scale.setScalar(to.scale);
			return;
		}
		if (follow) {
			// A dragged Card keeps up with the pointer.
			flight.current = null;
			const ease = 1 - 1e-9 ** delta;
			node.position.lerp(follow, ease);
			node.quaternion.slerp(followQuaternion, ease);
			node.scale.setScalar(THREE.MathUtils.lerp(node.scale.x, dragScale, ease));
			return;
		}
		// A new place (the layout made again) starts a new flight from here.
		const aimed = flight.current ? samePose(flight.current.to, target) : false;
		if (!aimed) {
			const distance = node.position.distanceTo(target.position);
			if (distance < 1e-4 && node.quaternion.equals(target.quaternion)) {
				flight.current = null;
				return;
			}
			flight.current = {
				from: {
					position: node.position.clone(),
					quaternion: node.quaternion.clone(),
					scale: node.scale.x,
				},
				to: target,
				elapsed: 0,
				duration: flightTime(distance),
				arc: Math.min(1.2, distance * 0.12),
			};
		}
		const leg = flight.current;
		if (!leg) return;
		leg.elapsed = Math.min(leg.duration, leg.elapsed + delta);
		const t = leg.elapsed / leg.duration;
		const eased = easeInOut(t);
		node.position.lerpVectors(leg.from.position, leg.to.position, eased);
		node.position.y += Math.sin(Math.PI * t) * leg.arc;
		node.quaternion.slerpQuaternions(
			leg.from.quaternion,
			leg.to.quaternion,
			eased,
		);
		node.scale.setScalar(
			THREE.MathUtils.lerp(leg.from.scale, leg.to.scale, eased),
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
	enlarged: boolean,
	onEnlarge: (card: CardId | null) => void,
	dragging: boolean,
) => {
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	// Whether this Card is the enlarged one, from the store: a move, a key or
	// another Card can change it while the pointer rests here.
	const shown = useRef(enlarged);
	shown.current = enlarged;
	const held = useRef(false);
	useEffect(() => () => clearTimeout(timer.current), []);
	const after = (ms: number, run: () => void) => {
		clearTimeout(timer.current);
		timer.current = setTimeout(run, ms);
	};
	/** Enlarges the Card after a moment; a hold also swallows its click. */
	const show = (byHold: boolean) =>
		after(enlargeDelay, () => {
			held.current = byHold;
			onEnlarge(id);
		});
	/** Puts this Card back, if it is still the enlarged one. */
	const putBack = () =>
		after(putBackDelay, () => {
			if (shown.current) onEnlarge(null);
		});
	return {
		onPointerOver: (event: ThreeEvent<PointerEvent>) => {
			event.stopPropagation();
			if (shown.current) clearTimeout(timer.current);
			else if (event.pointerType === "mouse" && !dragging) show(false);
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
		/** Stops a hover or hold from enlarging, and puts the Card back. */
		cancel: () => {
			clearTimeout(timer.current);
			if (shown.current) onEnlarge(null);
		},
	};
};

type TableCardProps = {
	id: CardId;
	place: Place;
	from: Place;
	glow: "accent" | "opponent" | null;
	reducedMotion: boolean;
	/** The point the Card follows while it is dragged. */
	follow: THREE.Vector3 | null;
	/** True while any Card is dragged: hovering enlarges nothing then. */
	dragging: boolean;
	/** True while this Card is the enlarged one. */
	enlarged: boolean;
	anchors: Anchors;
	/** A tap on it; without one, the tap goes to what is under it (your Area). */
	onClick?: () => void;
	/** A press that may become a drag, with what to stop when it does. */
	onPress?: (event: ThreeEvent<PointerEvent>, onDrag: () => void) => void;
	onEnlarge: (card: CardId | null) => void;
};

const TableCard = ({
	id,
	place,
	from,
	glow,
	reducedMotion,
	follow,
	dragging,
	enlarged,
	anchors,
	onClick,
	onPress,
	onEnlarge,
}: TableCardProps) => {
	const pin = (name: string) => (object: THREE.Object3D | null) => {
		if (object) anchors.current.set(name, object);
		else anchors.current.delete(name);
	};
	const display = useCardDisplay(id);
	const group = useFlight(place, from, reducedMotion, follow);
	const { swallowClick, cancel, ...gestures } = useEnlargeGestures(
		id,
		enlarged,
		onEnlarge,
		dragging,
	);
	return (
		<group
			ref={group}
			{...gestures}
			onPointerDown={(event) => {
				gestures.onPointerDown(event);
				onPress?.(event, cancel);
			}}
			onClick={(event) => {
				// A hold that enlarged the Card ends there; a Card without a tap
				// of its own (one in your Area) lets the tap reach your Area.
				if (swallowClick()) {
					event.stopPropagation();
					return;
				}
				if (!onClick) return;
				event.stopPropagation();
				onClick();
			}}
		>
			<Card {...display} />
			{glow && <CardGlow color={glow} reducedMotion={reducedMotion} />}
			<object3D ref={pin(cornerOf(id))} position={cornerAnchor} />
			<object3D ref={pin(markOf(id))} position={markAnchor} />
		</group>
	);
};

/**
 * A Card's back alone: near-black with a light ϕ, and a glow around it
 * like a Card's. Like a Card's own back it faces away (−z), so it lies
 * face down in the same place.
 */
const CardBack = ({
	glow = false,
	reducedMotion = false,
}: {
	glow?: boolean;
	reducedMotion?: boolean;
}) => (
	<group rotation={[0, Math.PI, 0]}>
		{glow && (
			<CardGlow color="accent" reducedMotion={reducedMotion} depth={0.115} />
		)}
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
	follow = null,
	glow = false,
}: {
	place: Place;
	from: Place;
	reducedMotion: boolean;
	follow?: THREE.Vector3 | null;
	glow?: boolean;
}) => {
	const group = useFlight(
		place,
		from,
		reducedMotion,
		follow,
		dragBackQuaternion,
	);
	return (
		<group ref={group}>
			<CardBack glow={glow} reducedMotion={reducedMotion} />
		</group>
	);
};

/** The face-down Deck, as thick as the Cards left in it. */
const Deck = ({
	count,
	onClick,
	onPress,
}: {
	count: number;
	onClick: () => void;
	/** A press that may become a drag of the top Card. */
	onPress?: (event: ThreeEvent<PointerEvent>) => void;
}) => {
	if (count === 0) return null;
	const thickness = 0.012 * count;
	const [x, , z] = deck.position;
	return (
		// A 3D object: D draws from the Deck.
		// biome-ignore lint/a11y/useKeyWithClickEvents: see above
		<group
			onPointerDown={(event) => {
				event.stopPropagation();
				onPress?.(event);
			}}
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

/** Your Area: a lifted Card is played by tapping it. */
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
				<meshBasicMaterial transparent opacity={0} depthWrite={false} />
			</mesh>
		</group>
	);
};

/**
 * Drags on the table: a press that moves a few pixels becomes a drag, the
 * dragged Card follows the pointer over the table, and letting go drops it
 * on the zone under the pointer. The pointer is followed on the window, so
 * a drag goes on when it leaves the Card.
 */
const useTableDrag = ({
	zones,
	dropTarget,
	onDrop,
}: {
	zones: TableLayout["zones"];
	dropTarget: TableSceneProps["dropTarget"];
	onDrop: (source: DragSource, zone: DropZone | null, at: Vec3) => void;
}) => {
	const { camera, gl } = useThree();
	const point = useMemo(() => new THREE.Vector3(), []);
	const onTable = useMemo(() => new THREE.Vector3(), []);
	const plane = useMemo(
		() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -dragHeight),
		[],
	);
	const raycaster = useMemo(() => new THREE.Raycaster(), []);
	const pointer = useMemo(() => new THREE.Vector2(), []);
	const [drag, setDrag] = useState<{
		source: DragSource;
		target: DropZone;
	} | null>(null);
	const [over, setOver] = useState<DropZone | null>(null);
	const dragged = useRef(false);
	const latest = useRef({ zones, dropTarget, onDrop });
	latest.current = { zones, dropTarget, onDrop };
	const stop = useRef(() => {});
	useEffect(() => () => stop.current(), []);

	/** Moves the drag point under the pointer; the zone under it, if any. */
	const track = (event: PointerEvent): DropZone | null => {
		const rect = gl.domElement.getBoundingClientRect();
		pointer.set(
			((event.clientX - rect.left) / rect.width) * 2 - 1,
			-((event.clientY - rect.top) / rect.height) * 2 + 1,
		);
		raycaster.setFromCamera(pointer, camera);
		const { ray } = raycaster;
		if (!ray.intersectPlane(plane, onTable)) return null;
		// The Card rides up along the same ray, so it stays under the pointer.
		const lift = (dragHeightAt(onTable.z) - ray.origin.y) / ray.direction.y;
		ray.at(lift, point);
		return dropZoneAt([onTable.x, onTable.z], latest.current.zones);
	};

	const press = (
		source: DragSource,
		event: ThreeEvent<PointerEvent>,
		onDrag: () => void,
	) => {
		const target = latest.current.dropTarget(source);
		if (target === null || event.button !== 0) return;
		const { clientX, clientY, pointerId } = event.nativeEvent;
		let moving = false;
		let zone: DropZone | null = null;
		const move = (next: PointerEvent) => {
			if (next.pointerId !== pointerId) return;
			if (!moving) {
				const distance = Math.hypot(
					next.clientX - clientX,
					next.clientY - clientY,
				);
				if (distance < dragThreshold) return;
				moving = true;
				onDrag();
				setDrag({ source, target });
			}
			const now = track(next);
			if (now !== zone) {
				zone = now;
				setOver(now);
			}
		};
		const end = (last: PointerEvent) => {
			if (last.pointerId !== pointerId) return;
			stop.current();
			if (!moving) return;
			// The click that ends a drag isn't a tap; forget it after that.
			dragged.current = true;
			setTimeout(() => {
				dragged.current = false;
			});
			const landing = last.type === "pointerup" ? track(last) : null;
			latest.current.onDrop(source, landing, [point.x, point.y, point.z]);
			setDrag(null);
			setOver(null);
		};
		// A new press ends any drag still going (a second finger on a touch
		// screen): that Card goes back, and this press starts afresh.
		stop.current();
		setDrag(null);
		setOver(null);
		window.addEventListener("pointermove", move);
		window.addEventListener("pointerup", end);
		window.addEventListener("pointercancel", end);
		stop.current = () => {
			window.removeEventListener("pointermove", move);
			window.removeEventListener("pointerup", end);
			window.removeEventListener("pointercancel", end);
			stop.current = () => {};
		};
	};

	return {
		drag,
		over,
		point,
		press,
		/** True for the click that ends a drag, which isn't a tap. */
		endedDrag: () => dragged.current,
	};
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
	/**
	 * Anchors to follow in place of `at` once they are all on the table: the
	 * label sits at their middle.
	 */
	follow?: string[];
	/**
	 * Centred on its point, ending there (a label to the left of a thing) or
	 * starting there (to the right of a thing).
	 */
	align: "centre" | "end" | "start";
	/** Kept inside the table's width, for a wide label near an edge. */
	keepInside?: boolean;
	/**
	 * The most room it may take across the table, in world units: a longer
	 * label wraps onto more lines, so neighbouring labels never overlap.
	 */
	width?: number;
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
	anchors,
}: {
	labels: TableLabel[];
	elements: React.RefObject<Map<string, HTMLElement>>;
	anchors: Anchors;
}) => {
	const point = useMemo(() => new THREE.Vector3(), []);
	const anchor = useMemo(() => new THREE.Vector3(), []);
	const edge = useMemo(() => new THREE.Vector3(), []);
	/** Where a label sits on the table now: its anchors' middle, or `at`. */
	const placeOf = (label: TableLabel) => {
		const followed = (label.follow ?? []).flatMap((name) => {
			const object = anchors.current.get(name);
			return object ? [object] : [];
		});
		if (!label.follow || followed.length < label.follow.length)
			return point.set(...label.at);
		point.set(0, 0, 0);
		for (const object of followed) point.add(object.getWorldPosition(anchor));
		return point.divideScalar(followed.length);
	};
	useFrame(({ camera, size }) => {
		for (const label of labels) {
			const element = elements.current.get(label.id);
			if (!element) continue;
			placeOf(label);
			if (label.width !== undefined)
				edge
					.copy(point)
					.setX(point.x + label.width)
					.project(camera);
			point.project(camera);
			if (label.width !== undefined) {
				const across = ((edge.x - point.x) / 2) * size.width;
				element.style.maxWidth = `${Math.abs(across)}px`;
			}
			let x = ((point.x + 1) / 2) * size.width;
			const y = ((1 - point.y) / 2) * size.height;
			const shift = { centre: 0.5, end: 1, start: 0 }[label.align];
			if (label.keepInside) {
				const width = element.offsetWidth;
				const margin = 16;
				const left = THREE.MathUtils.clamp(
					x - shift * width,
					margin,
					Math.max(margin, size.width - width - margin),
				);
				x = left + shift * width;
			}
			element.style.transform = `translate(${x}px, ${y}px) translate(${-shift * 100}%, -50%)`;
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
	anchors,
	view,
	events,
	selected,
	enlarged,
	computerTakes,
	formed,
	yourMove,
	reducedMotion,
	onDeck,
	onAgora,
	onHand,
	onArea,
	onEnlarge,
	dropTarget,
	onDrop,
}: Omit<TableSceneProps, "language"> & {
	layout: TableLayout;
	labels: TableLabel[];
	labelElements: React.RefObject<Map<string, HTMLElement>>;
	anchors: Anchors;
}) => {
	// Each Card's first place, kept so it never jumps when it re-renders.
	const arrivals = useRef(new Map<CardId, Place>());
	const backArrivals = useRef<Place[]>([]);
	// Where the Deck's top Card was let go, for the Card it draws to fly from.
	const droppedFromDeck = useRef<Place | null>(null);

	const { drag, over, point, press, endedDrag } = useTableDrag({
		zones: layout.zones,
		dropTarget,
		onDrop: (source, zone, at) => {
			const drew = onDrop(source, zone);
			if (drew && source.kind === "deck")
				droppedFromDeck.current = {
					position: at,
					rotation: faceDown,
					scale: dragScale,
				};
		},
	});
	const dragging = drag !== null;
	const isDragged = (source: DragSource) =>
		drag !== null && JSON.stringify(drag.source) === JSON.stringify(source);

	/** True while the drag is over the place it can land. */
	const landing = drag !== null && over === drag.target;

	/** Both Cards of each Combination just formed glow gold, on either side. */
	const combined = new Set(
		(formed?.combinations ?? []).flatMap((scored) => [
			scored.combination.philosopher,
			partnerOf(scored),
		]),
	);
	const glowOf = (id: CardId): TableCardProps["glow"] => {
		// A dragged Card glows only over where it can land.
		const source = sourceOf(id);
		if (source && isDragged(source)) return landing ? "accent" : null;
		if (id === selected || combined.has(id)) return "accent";
		if (computerTakes !== null && view.agora[computerTakes] === id)
			return "opponent";
		return null;
	};
	/** What dragging this Card moves, if it is the Agora's or your Hand's. */
	const sourceOf = (id: CardId): DragSource | null => {
		const slot = view.agora.indexOf(id);
		if (slot !== -1) return { kind: "agora", slot };
		if (view.hand.includes(id)) return { kind: "hand", card: id };
		return null;
	};
	const clickOf = (id: CardId): (() => void) | undefined => {
		if (!yourMove) return undefined;
		const slot = view.agora.indexOf(id);
		if (slot !== -1)
			return () => {
				if (!endedDrag()) onAgora(slot);
			};
		if (view.hand.includes(id))
			return () => {
				if (!endedDrag()) onHand(id);
			};
		return undefined;
	};

	const ids = [...layout.cards.keys()];
	for (const id of ids) {
		if (arrivals.current.has(id)) continue;
		const fromDeck = droppedFromDeck.current;
		if (fromDeck && view.hand.includes(id)) {
			arrivals.current.set(id, fromDeck);
			droppedFromDeck.current = null;
		} else {
			arrivals.current.set(id, arrivesFrom(id, view, events));
		}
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
			<LabelPins labels={labels} elements={labelElements} anchors={anchors} />
			{formed?.combinations.map((scored) => (
				<CombinationLine
					key={`${formed.id}-${JSON.stringify(scored.combination)}`}
					from={markOf(scored.combination.philosopher)}
					to={markOf(partnerOf(scored))}
					anchors={anchors}
				/>
			))}
			<AreaTarget
				outline={layout.areas.you}
				active={
					yourMove && view.step === "play" && selected !== null && !dragging
				}
				onClick={() => {
					if (!endedDrag()) onArea();
				}}
			/>
			<Suspense fallback={null}>
				<Deck
					count={view.deckSize}
					onClick={() => {
						if (yourMove && !endedDrag()) onDeck();
					}}
					onPress={(event) =>
						press({ kind: "deck" }, event, () => onEnlarge(null))
					}
				/>
				{drag?.source.kind === "deck" && (
					<FlyingBack
						place={deck}
						from={deck}
						reducedMotion={reducedMotion}
						follow={point}
						glow={landing}
					/>
				)}
			</Suspense>
			{ids.map((id) => {
				const place = layout.cards.get(id);
				if (!place) return null;
				const onClick = clickOf(id);
				const source = sourceOf(id);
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
							follow={source && isDragged(source) ? point : null}
							dragging={dragging}
							enlarged={id === enlarged}
							anchors={anchors}
							onEnlarge={onEnlarge}
							{...(onClick ? { onClick } : {})}
							{...(source
								? {
										onPress: (event, onDrag) =>
											press(source, event, () => {
												onDrag();
												onEnlarge(null);
											}),
									}
								: {})}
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
	formed: Formed | null,
	reducedMotion: boolean,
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
	// Shown on the Discard step too, before the pile has a Card to drop on.
	if (view.discards.length > 0 || view.step === "discard")
		labels.push({
			id: "discards",
			at: labelAnchors.discards,
			align: "centre",
			className: "text-[13px] text-ink-300",
			content: strings.discards,
		});
	// Under each School column: how close it is to a Complete School.
	for (const side of ["you", "opponent"] as const) {
		for (const column of layout.columns[side])
			labels.push({
				id: `column-${side}-${column.school}`,
				at: column.label,
				align: "centre",
				width: columnLabelWidth,
				className: `whitespace-normal! text-center leading-tight ${
					side === "you"
						? "text-[13px] font-medium text-ink-100"
						: "text-xs text-ink-300"
				}`,
				content: strings.columnLabel(
					cardName(column.school, language),
					column.hasSchool,
					column.philosophers,
					column.of,
				),
			});
	}
	// A "+n" on each Hand Card that would score now, but not while you pick
	// one to discard.
	if (!discarding(view) && view.step !== "over")
		for (const id of view.hand) {
			const points = pointsIfPlayed(view, id);
			const place = layout.cards.get(id);
			if (points > 0 && place)
				labels.push({
					id: `badge-${id}`,
					at: place.position,
					follow: [cornerOf(id)],
					align: "centre",
					className: "",
					content: <span className={pointsBadge}>+{points}</span>,
				});
		}
	if (formed)
		labels.push(
			...formedLabels(language, view.seat, layout, formed, reducedMotion),
		);
	return labels;
};

/**
 * A Combination just formed: a "+n" floating up beside each gold line, and
 * the banners with their reasons beside the Area it formed in.
 */
const formedLabels = (
	language: Language,
	you: Seat,
	layout: TableLayout,
	formed: Formed,
	reducedMotion: boolean,
): TableLabel[] => {
	const motion = (name: string) => (reducedMotion ? "" : name);
	const side = formed.seat === you ? "you" : "opponent";
	const area = layout.areas[side];
	const points = formed.combinations.map((scored): TableLabel => {
		// The Combination's two Cards.
		const both = [scored.combination.philosopher, partnerOf(scored)];
		const [a, b] = both.map(
			(id) => layout.cards.get(id)?.position ?? area.centre,
		) as [Vec3, Vec3];
		return {
			// A new id for each Combination formed, so the "+n" floats anew.
			id: `points-${formed.id}-${both.join("-")}`,
			at: [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2],
			follow: both.map(markOf),
			align: "end",
			className: "",
			content: (
				<span className={`${floatingPoints} ${motion("animate-float-up")}`}>
					+{scored.points}
				</span>
			),
		};
	});
	const banners: TableLabel = {
		id: `banners-${formed.id}`,
		at: [area.centre[0] + area.width / 2 + 0.35, 0, area.centre[2]],
		align: "start",
		keepInside: true,
		className: "",
		content: (
			<div className={`flex flex-col gap-2 ${motion("animate-fade-in")}`}>
				{formed.combinations.map((scored) => (
					<CombinationBanner
						key={JSON.stringify(scored.combination)}
						language={language}
						scored={scored}
					/>
				))}
			</div>
		),
	};
	return [...points, banners];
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
	const labels = tableLabels(
		language,
		props.view,
		layout,
		props.formed,
		props.reducedMotion,
	);
	const labelElements = useRef(new Map<string, HTMLElement>());
	const anchors = useRef(new Map<string, THREE.Object3D>());
	return (
		<div className="relative w-full h-full">
			{/* A near plane of 2 keeps a Card's back from showing through its front. */}
			<Canvas
				dpr={[1, 2]}
				camera={{ fov: 42, near: 2, far: 80, position: [0, 14.5, 11.5] }}
				onPointerMissed={() => props.onEnlarge(null)}
				// A drag on a touch screen moves the Card, not the page.
				style={{ touchAction: "none" }}
			>
				<CameraRig />
				<TableContents
					{...props}
					layout={layout}
					labels={labels}
					labelElements={labelElements}
					anchors={anchors}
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
