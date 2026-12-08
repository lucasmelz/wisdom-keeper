// PROTOTYPE variant B, "Top-down ledger": an orthographic camera straight down, so the table
// reads like a flat board (closest to a phone in portrait). Each Area has a fixed column per
// School (8 of them, labelled, with "n/m Philosophers" progress toward a Complete School).
// Your Hand is HTML, not 3D: large, readable, and each card previews what it would score.
// Input: tap Deck/Agora to draw; drag a Hand card up onto the table, or tap it then "Play".
// Scoring: the column pulses, "+n" over it, and a ledger lists every Combination and why.
import { Html } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { GameProps } from "./VersusBoardPrototype";
import { CARDS, type Game, SCHOOL_NAMES, combinationsFor } from "./engine";
import { DeckStack, FACE_DOWN, FACE_UP, type Place, TweenCard } from "./parts";
import type * as THREE from "three";
import { schools } from "../../data/english/cards";

const S = 0.22;
const COL_W = 1.25;
const DECK: Place = { pos: [-2.6, 0, 0], rot: FACE_DOWN, scale: S };
const colX = (i: number) => (i - 3.5) * COL_W;

function layout(g: Game) {
	const m: Record<string, Place> = {};
	g.agora.forEach((id, i) => {
		m[id] = { pos: [-0.9 + i * 1.3, 0.02, 0], rot: FACE_UP, scale: S };
	});
	for (const p of [0, 1] as const) {
		SCHOOL_NAMES.forEach((school, ci) => {
			const inCol = g.areas[p]
				.filter((id) => CARDS[id].school === school)
				.sort(
					(a, b) =>
						["school", "philosopher", "idea"].indexOf(CARDS[a].kind) -
						["school", "philosopher", "idea"].indexOf(CARDS[b].kind),
				);
			inCol.forEach((id, k) => {
				// Yours grow down from the centre strip, the opponent's grow up from it.
				const z = p === 0 ? 2.3 + k * 0.36 : -2.3 - k * 0.36;
				m[id] = {
					pos: [colX(ci), 0.02 + k * 0.01, z],
					rot: FACE_UP,
					scale: p === 0 ? S : S * 0.85,
				};
			});
		});
	}
	// Hands are not on the table in this variant: park them off-screen at the Deck.
	for (const id of [...g.hands[0], ...g.hands[1]])
		m[id] = { ...DECK, pos: [-2.6, -2, 0] };
	return m;
}

function OrthoRig() {
	const { camera, size } = useThree();
	useEffect(() => {
		camera.position.set(0, 20, 0.6);
		camera.lookAt(0, 0, 0.6);
		// fit ~10.5 world units wide and ~11 tall
		(camera as THREE.OrthographicCamera).zoom = Math.min(
			size.width / 10.5,
			size.height / 11,
		);
		camera.updateProjectionMatrix();
	}, [camera, size]);
	return null;
}

function progress(area: string[], schoolName: string) {
	const s = schools.find((x) => x.name === schoolName);
	if (!s) return "";
	const names = area.map((a) => CARDS[a].name);
	const n = s.philosophers.filter((p) => names.includes(p)).length;
	return `${names.includes(s.name) ? "◆" : "◇"} ${n}/${s.philosophers.length}`;
}

export function VariantB({ game, draw, play }: GameProps) {
	const [selected, setSelected] = useState<string | null>(null);
	const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(
		null,
	);
	const handRef = useRef<HTMLDivElement>(null);
	const myDraw = game.turn === 0 && game.phase === "draw" && !game.over;
	const myPlay = game.turn === 0 && game.phase === "play" && !game.over;
	const places = useMemo(() => layout(game), [game]);
	const flashSchools = new Set(
		game.lastEvents.flatMap((e) => e.cards.map((c) => CARDS[c].school)),
	);
	const tableIds = [...game.agora, ...game.areas[0], ...game.areas[1]];

	const onHandPointerDown = (id: string) => (e: React.PointerEvent) => {
		if (!myPlay) return;
		const start = { x: e.clientX, y: e.clientY };
		let moved = false;
		const move = (ev: PointerEvent) => {
			if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 8)
				moved = true;
			if (moved) setDrag({ id, x: ev.clientX, y: ev.clientY });
		};
		const up = (ev: PointerEvent) => {
			window.removeEventListener("pointermove", move);
			window.removeEventListener("pointerup", up);
			setDrag(null);
			const handTop = handRef.current?.getBoundingClientRect().top ?? 0;
			if (moved && ev.clientY < handTop - 30) {
				play(id);
				setSelected(null);
			} else if (!moved) setSelected((s) => (s === id ? null : id));
		};
		window.addEventListener("pointermove", move);
		window.addEventListener("pointerup", up);
	};

	return (
		<div className="flex h-full w-full select-none flex-col md:flex-row">
			<div className="relative min-h-0 flex-1">
				<Canvas orthographic style={{ touchAction: "none" }}>
					<OrthoRig />
					<color attach="background" args={["#1f2a22"]} />
					<ambientLight intensity={2.6} />
					{/* School column guides for both Areas */}
					{SCHOOL_NAMES.map((school, ci) =>
						([0, 1] as const).map((p) => {
							const flash =
								flashSchools.has(school) && game.lastEvents[0]?.player === p;
							return (
								<group key={`${school}-${p}`}>
									<mesh
										rotation={[-Math.PI / 2, 0, 0]}
										position={[colX(ci), -0.01, p === 0 ? 3.3 : -3.2]}
									>
										<planeGeometry args={[COL_W - 0.1, 3.1]} />
										<meshBasicMaterial
											color={flash ? "#ffd54a" : "#2d3b31"}
											transparent
											opacity={flash ? 0.6 : 1}
										/>
									</mesh>
									<Html
										position={[colX(ci), 0, p === 0 ? 1.55 : -1.55]}
										center
										style={{ pointerEvents: "none" }}
									>
										<div className="w-16 text-center text-[9px] leading-tight text-emerald-100/70">
											{school.replace(" School", "")}
											<br />
											{progress(game.areas[p], school)}
										</div>
									</Html>
								</group>
							);
						}),
					)}
					<Suspense fallback={null}>
						<DeckStack
							count={game.deck.length}
							topId={game.deck[0]}
							place={DECK}
							highlight={myDraw}
							onClick={() => myDraw && draw("deck")}
						/>
						{tableIds.map((id) => (
							<TweenCard
								key={id}
								id={id}
								place={places[id]}
								from={DECK}
								highlight={
									(myDraw && game.agora.includes(id)) ||
									game.lastEvents.some((e) => e.cards.includes(id))
								}
								onClick={() => {
									const i = game.agora.indexOf(id);
									if (myDraw && i >= 0) draw(i);
								}}
							/>
						))}
					</Suspense>
					{game.lastEvents.map((e, i) => {
						const p = places[e.cards[0]];
						if (!p) return null;
						return (
							<Html
								key={e.key}
								position={[p.pos[0], 0.5, p.pos[2] + i * 0.4]}
								center
							>
								<div className="animate-bounce rounded-full bg-amber-400 px-2 font-bold text-stone-900 shadow">
									+{e.points}
								</div>
							</Html>
						);
					})}
				</Canvas>
				<div className="pointer-events-none absolute inset-x-0 top-1 text-center text-xs text-emerald-100/80">
					Computer · Hand {"▮".repeat(game.hands[1].length)}
				</div>
				<div className="pointer-events-none absolute left-1/2 top-1/2 -translate-y-1/2 translate-x-28 text-xs text-emerald-100/70">
					{""}
				</div>
			</div>

			{/* Ledger: the scores and every Combination, with its reason */}
			<aside className="max-h-40 overflow-y-auto border-emerald-900 bg-stone-950/90 p-3 text-xs md:max-h-none md:w-72 md:border-l">
				<div className="mb-2 flex justify-between text-sm">
					<span>
						You <b className="text-xl">{game.scores[0]}</b>
					</span>
					<span className="text-stone-400">
						{game.over
							? "Game over"
							: game.turn === 0
								? "Your turn"
								: "Computer's turn"}
					</span>
					<span>
						Computer <b className="text-xl">{game.scores[1]}</b>
					</span>
				</div>
				{[...game.events].reverse().map((e) => (
					<div
						key={`${e.player}-${e.key}`}
						className={`mb-1 rounded px-2 py-1 ${game.lastEvents.includes(e) ? "bg-amber-400 text-stone-900" : e.player === 0 ? "bg-emerald-900/60" : "bg-stone-800"}`}
					>
						<b>+{e.points}</b> {e.player === 0 ? "You" : "Computer"}: {e.reason}
					</div>
				))}
				{game.events.length === 0 && (
					<div className="text-stone-500">
						No Combinations yet. A Philosopher with their School scores 2 (+1 if
						founder); with one of their Ideas, 3.
					</div>
				)}
				<div className="mt-2 text-stone-500">{game.log.at(-1)}</div>
			</aside>

			{/* Hand: HTML cards, readable at any size, with a score preview */}
			<div
				ref={handRef}
				className="absolute inset-x-0 bottom-12 flex justify-center gap-2 px-2 md:right-72"
			>
				{game.hands[0].map((id) => {
					const c = CARDS[id];
					const pts = combinationsFor(game.areas[0], id, 0).reduce(
						(s, e) => s + e.points,
						0,
					);
					return (
						<div
							key={id}
							onPointerDown={onHandPointerDown(id)}
							style={{ touchAction: "none" }}
							className={`relative w-24 shrink cursor-grab select-none rounded-md border-2 bg-stone-100 p-1 text-stone-900 shadow-lg transition-transform ${selected === id ? "-translate-y-4 border-amber-400" : "border-transparent"} ${drag?.id === id ? "opacity-30" : ""}`}
						>
							<img
								src={c.image}
								alt=""
								className="h-14 w-full rounded object-cover"
								draggable={false}
							/>
							<div className="mt-1 text-[11px] font-semibold leading-tight">
								{c.name}
							</div>
							<div className="text-[9px] uppercase text-stone-500">
								{c.kind} · {c.school.replace(" School", "")}
							</div>
							{myPlay && pts > 0 && (
								<div className="absolute -right-2 -top-2 rounded-full bg-amber-400 px-1.5 text-xs font-bold">
									+{pts}
								</div>
							)}
						</div>
					);
				})}
			</div>
			{myPlay && (
				<div className="absolute bottom-56 left-1/2 flex -translate-x-1/2 gap-2 md:-ml-36">
					{selected && (
						<button
							type="button"
							className="rounded bg-amber-400 px-3 py-1 text-stone-900"
							onClick={() => {
								play(selected);
								setSelected(null);
							}}
						>
							Play {CARDS[selected].name}
						</button>
					)}
					<button
						type="button"
						className="rounded bg-stone-700 px-3 py-1"
						onClick={() => play(null)}
					>
						Play nothing
					</button>
				</div>
			)}
			{drag && (
				<div
					className="pointer-events-none fixed z-50 w-24 -translate-x-1/2 -translate-y-1/2 rounded-md bg-stone-100 p-1 text-[11px] font-semibold text-stone-900 shadow-2xl"
					style={{ left: drag.x, top: drag.y }}
				>
					<img
						src={CARDS[drag.id].image}
						alt=""
						className="h-14 w-full rounded object-cover"
					/>
					{CARDS[drag.id].name}
				</div>
			)}
		</div>
	);
}
