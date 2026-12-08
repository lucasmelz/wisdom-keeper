// PROTOTYPE variant C, "Theatre camera, drag to play": a low perspective camera that moves
// with the turn (Deck and Agora while drawing, your Area while playing, the opponent's Area
// on their turn). Cards stand tilted toward you; the opponent's Area sits on a raised step
// like a theatre. Areas form School clusters along an arc. Input is direct manipulation:
// drag an Agora card down into your Hand (or tap it / the Deck) to draw, drag a Hand card
// into the glowing Area to play. Scoring: an arc of light joins the two cards and a big
// banner says why.
import { Html, QuadraticBezierLine } from "@react-three/drei";
import {
	Canvas,
	type ThreeEvent,
	useFrame,
	useThree,
} from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { GameProps } from "./VersusBoardPrototype";
import { CARDS, type Game, SCHOOL_NAMES } from "./engine";
import { DeckStack, FACE_DOWN, type Place, TweenCard } from "./parts";

const S = 0.24;
const LEAN: [number, number, number] = [-Math.PI / 2 + 0.55, 0, 0];
const DECK: Place = { pos: [-3.6, 0, -0.4], rot: FACE_DOWN, scale: S };
const PLAY_ZONE = { zMin: 1.2, zMax: 4.3 };

function arcCluster(
	area: string[],
	radius: number,
	cz: number,
	y: number,
	flip: boolean,
) {
	const m: Record<string, Place> = {};
	const cols = SCHOOL_NAMES.filter((s) =>
		area.some((id) => CARDS[id].school === s),
	);
	cols.forEach((school, ci) => {
		const a = (ci - (cols.length - 1) / 2) * 0.32;
		const inCol = area.filter((id) => CARDS[id].school === school);
		inCol.forEach((id, k) => {
			const ak = a + (k - (inCol.length - 1) / 2) * 0.07;
			const x = Math.sin(ak) * radius;
			const z = cz + (flip ? -1 : 1) * (Math.cos(ak) * radius - radius) * -1;
			m[id] = {
				pos: [x, y + k * 0.02, z + k * 0.08 * (flip ? -1 : 1)],
				rot: [LEAN[0] + (flip ? 0.25 : 0), flip ? ak * 0.6 : -ak * 0.6, 0],
				scale: flip ? S * 0.9 : S,
			};
		});
	});
	return m;
}

function layout(g: Game, selected: string | null) {
	const m: Record<string, Place> = {
		...arcCluster(g.areas[0], 6, 2.2, 0.05, false),
		...arcCluster(g.areas[1], 6, -3.6, 0.9, true),
	};
	g.agora.forEach((id, i) => {
		m[id] = { pos: [-1.5 + i * 1.5, 0.05, -0.4], rot: LEAN, scale: S };
	});
	const h = g.hands[0];
	h.forEach((id, i) => {
		const t = i - (h.length - 1) / 2;
		const up = id === selected ? 0.4 : 0;
		m[id] = {
			pos: [t * 0.75, 1.5 + up - Math.abs(t) * 0.04, 4.9 - up * 0.3],
			rot: [-0.7, 0, -t * 0.08],
			scale: S * 0.62,
		};
	});
	g.hands[1].forEach((id, i) => {
		const t = i - (g.hands[1].length - 1) / 2;
		m[id] = {
			pos: [t * 0.6, 1.8, -6.3],
			rot: [Math.PI / 2 - 0.9, 0, Math.PI],
			scale: S * 0.7,
		};
	});
	return m;
}

const CAMS = {
	draw: {
		pos: new THREE.Vector3(0, 5.2, 9.2),
		look: new THREE.Vector3(0, 0, -0.2),
	},
	play: {
		pos: new THREE.Vector3(0, 6.8, 8.6),
		look: new THREE.Vector3(0, 0, 2.0),
	},
	theirs: {
		pos: new THREE.Vector3(0, 6.4, 9.8),
		look: new THREE.Vector3(0, 0.6, -1.8),
	},
};

function CameraRig({ shot }: { shot: keyof typeof CAMS }) {
	const { camera, size } = useThree();
	const look = useRef(new THREE.Vector3(0, 0, 0));
	const v = useRef(new THREE.Vector3());
	useFrame((_, dt) => {
		const k = 1 - 0.02 ** dt;
		const portrait = size.width / size.height < 1 ? 1.5 : 1;
		v.current.copy(CAMS[shot].pos).multiplyScalar(portrait);
		camera.position.lerp(v.current, k);
		look.current.lerp(CAMS[shot].look, k);
		camera.lookAt(look.current);
	});
	return null;
}

type Drag = {
	id: string;
	from: "hand" | "agora";
	pos: [number, number, number];
	moved: boolean;
};

export function VariantC({ game, draw, play }: GameProps) {
	const [selected, setSelected] = useState<string | null>(null);
	const [drag, setDrag] = useState<Drag | null>(null);
	const dragRef = useRef<Drag | null>(null);
	dragRef.current = drag;
	const myDraw = game.turn === 0 && game.phase === "draw" && !game.over;
	const myPlay = game.turn === 0 && game.phase === "play" && !game.over;
	const places = useMemo(() => layout(game, selected), [game, selected]);
	const shot =
		game.turn === 1 || game.over ? "theirs" : myDraw ? "draw" : "play";

	// Resolve the drop on any pointer release, even off the drag plane.
	useEffect(() => {
		const up = () => {
			const d = dragRef.current;
			if (!d) return;
			setDrag(null);
			if (d.from === "agora") {
				const i = game.agora.indexOf(d.id);
				if (!d.moved || d.pos[2] > 3.5) draw(i);
			} else if (d.moved) {
				if (d.pos[2] > PLAY_ZONE.zMin && d.pos[2] < PLAY_ZONE.zMax) {
					play(d.id);
					setSelected(null);
				}
			} else if (selected === d.id) {
				play(d.id);
				setSelected(null);
			} else setSelected(d.id);
		};
		window.addEventListener("pointerup", up);
		return () => window.removeEventListener("pointerup", up);
	}, [game, selected, draw, play]);

	const startDrag =
		(id: string, from: Drag["from"]) => (e: ThreeEvent<PointerEvent>) => {
			if ((from === "hand" && !myPlay) || (from === "agora" && !myDraw)) return;
			e.stopPropagation();
			setDrag({ id, from, pos: places[id].pos, moved: false });
		};

	const ids = [
		...game.agora,
		...game.areas[0],
		...game.areas[1],
		...game.hands[0],
		...game.hands[1],
	];
	const banner = game.lastEvents;

	return (
		<div className="relative h-full w-full select-none">
			<Canvas
				camera={{ fov: 45, position: [0, 5.2, 9.2] }}
				style={{ touchAction: "none" }}
			>
				<CameraRig shot={shot} />
				<color attach="background" args={["#14121c"]} />
				<fog attach="fog" args={["#14121c", 12, 22]} />
				<ambientLight intensity={1.6} />
				<spotLight
					position={[0, 9, 4]}
					angle={0.7}
					intensity={120}
					penumbra={0.6}
				/>
				{/* floor and the opponent's raised step */}
				<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
					<planeGeometry args={[30, 30]} />
					<meshStandardMaterial color="#3a3346" />
				</mesh>
				<mesh position={[0, 0.4, -4.6]}>
					<boxGeometry args={[14, 0.8, 3.4]} />
					<meshStandardMaterial color="#4a4058" />
				</mesh>
				{/* play zone, glowing while you drag a Hand card */}
				<mesh
					rotation={[-Math.PI / 2, 0, 0]}
					position={[0, 0.01, (PLAY_ZONE.zMin + PLAY_ZONE.zMax) / 2]}
				>
					<planeGeometry args={[11, PLAY_ZONE.zMax - PLAY_ZONE.zMin]} />
					<meshBasicMaterial
						color="#ffd54a"
						transparent
						opacity={drag?.from === "hand" ? 0.25 : myPlay ? 0.06 : 0}
					/>
				</mesh>
				{/* always-mounted drag plane, so the first move after pointerdown is caught */}
				<mesh
					rotation={[-Math.PI / 2, 0, 0]}
					position={[0, 0.6, 0]}
					onPointerMove={(e) => {
						if (!dragRef.current) return;
						const p: [number, number, number] = [e.point.x, 1.0, e.point.z];
						const d0 = dragRef.current.pos;
						const moved =
							dragRef.current.moved ||
							Math.hypot(p[0] - d0[0], p[2] - d0[2]) > 0.3;
						setDrag((d) => d && { ...d, moved, pos: moved ? p : d.pos });
					}}
				>
					<planeGeometry args={[60, 60]} />
					<meshBasicMaterial visible={false} />
				</mesh>
				<Suspense fallback={null}>
					<DeckStack
						count={game.deck.length}
						topId={game.deck[0]}
						place={DECK}
						highlight={myDraw}
						onClick={() => myDraw && draw("deck")}
					/>
					{ids.map((id) => {
						const dragging = drag?.id === id && drag.moved;
						const place = dragging
							? {
									pos: drag.pos,
									rot: [-1.1, 0, 0] as [number, number, number],
									scale: S,
								}
							: places[id];
						return (
							<TweenCard
								key={id}
								id={id}
								place={place}
								from={DECK}
								highlight={
									(myDraw && game.agora.includes(id)) ||
									id === selected ||
									game.lastEvents.some((e) => e.cards.includes(id))
								}
								onPointerDown={
									game.hands[0].includes(id)
										? startDrag(id, "hand")
										: game.agora.includes(id)
											? startDrag(id, "agora")
											: undefined
								}
							/>
						);
					})}
					{game.lastEvents
						.filter((e) => e.kind !== "complete")
						.map((e) => {
							const a = places[e.cards[0]]?.pos;
							const b = places[e.cards[1]]?.pos;
							if (!a || !b) return null;
							return (
								<QuadraticBezierLine
									key={e.key}
									start={[a[0], a[1] + 0.5, a[2]]}
									end={[b[0], b[1] + 0.5, b[2]]}
									mid={[(a[0] + b[0]) / 2, 2.4, (a[2] + b[2]) / 2]}
									color="#ffd54a"
									lineWidth={5}
								/>
							);
						})}
				</Suspense>
				<Html
					position={[-3.6, 0, 0.6]}
					center
					style={{ pointerEvents: "none" }}
				>
					<div className="whitespace-nowrap text-[10px] text-violet-200/70">
						Deck {game.deck.length}
					</div>
				</Html>
			</Canvas>

			<div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-3 font-serif">
				<div className="text-violet-100">
					<div className="text-xs uppercase tracking-widest opacity-60">
						Computer
					</div>
					<div className="text-3xl">{game.scores[1]}</div>
				</div>
				<div className="self-center text-sm text-violet-100/80">
					{game.over
						? "Game over"
						: game.turn === 1
							? "The Computer is thinking…"
							: myDraw
								? "Drag an Agora card into your Hand, or tap the Deck"
								: "Drag a card into your Area (tap twice also works)"}
				</div>
				<div className="text-right text-violet-100">
					<div className="text-xs uppercase tracking-widest opacity-60">
						You
					</div>
					<div className="text-3xl">{game.scores[0]}</div>
				</div>
			</div>
			{myPlay && (
				<button
					type="button"
					className="absolute bottom-14 right-3 rounded-full border border-violet-300/40 px-4 py-2 text-sm text-violet-100"
					onClick={() => play(null)}
				>
					Play nothing
				</button>
			)}
			{banner.length > 0 && (
				<div
					key={banner.map((b) => b.key).join()}
					className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center"
				>
					<div
						className="text-center font-serif text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
						style={{ animation: "protoFade 3s forwards" }}
					>
						<div className="text-6xl">
							+{banner.reduce((s, e) => s + e.points, 0)}
						</div>
						{banner.map((e) => (
							<div key={e.key} className="text-lg">
								{e.reason}
							</div>
						))}
					</div>
					<style>
						{
							"@keyframes protoFade{0%{opacity:0;transform:scale(.8)}15%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0}}"
						}
					</style>
				</div>
			)}
		</div>
	);
}
