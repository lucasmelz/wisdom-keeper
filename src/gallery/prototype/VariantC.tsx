// PROTOTYPE, throwaway. Variant C, "Timeline map": every Card laid out on one big map you pan
// and pinch-zoom. Schools run left to right by their founder's birth year; Philosophers stack
// above their School (oldest nearest), Ideas below. Lines are the Combinations. A School chip
// flies the camera to that column; tapping a card focuses it, lights up its Combinations and
// opens the study sheet. Cards stay face up here: no flipping, the sheet carries the study info.
import {
	Line,
	OrbitControls,
	QuadraticBezierLine,
	Text,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
	BY_ID,
	type Kind,
	SCHOOLS,
	ideasOf,
	members,
	related,
	year,
} from "./data";
import { GalleryCard, KindToggle, SchoolChips, StudyPanel } from "./parts";

const COL = 8;
const ROW = 9;

type Pos = Record<string, [number, number]>;

function layout(): Pos {
	const pos: Pos = {};
	const x0 = -((SCHOOLS.length - 1) * COL) / 2;
	SCHOOLS.forEach((s, k) => {
		const x = x0 + k * COL;
		pos[s.id] = [x, 0];
		members(s.id).forEach((p, j) => {
			pos[p.id] = [x, ROW * (j + 1)];
		});
		ideasOf(s.id).forEach((i, j) => {
			pos[i.id] = [x, -ROW * (j + 1)];
		});
	});
	return pos;
}

type Edge = { a: string; b: string; gold: boolean; curve: boolean };
function edges(): Edge[] {
	const out: Edge[] = [];
	for (const s of SCHOOLS)
		for (const p of members(s.id))
			out.push({ a: p.id, b: s.id, gold: s.founder === p.id, curve: false });
	for (const s of SCHOOLS)
		for (const i of ideasOf(s.id))
			for (const p of i.philosophers ?? [])
				out.push({ a: i.id, b: p, gold: false, curve: true });
	return out;
}

type Goal = { x: number; y: number; dist: number } | null;

export function VariantC() {
	const [kind, setKind] = useState<Kind | null>(null);
	const [school, setSchool] = useState<string | null>(null);
	const [focus, setFocus] = useState<string | null>(null);
	const goal = useRef<Goal>(null);
	const pos = useMemo(layout, []);
	const allEdges = useMemo(edges, []);
	const lit = focus ? related(focus) : null;
	const shown = (id: string) => !kind || BY_ID[id].kind === kind;

	const fly = (id: string, dist = 24) => {
		const [x, y] = pos[id];
		goal.current = { x, y, dist };
	};
	const focusOn = (id: string) => {
		setFocus(id);
		fly(id);
	};

	return (
		<div className="w-full h-full flex flex-col">
			<header className="px-4 pt-3 pb-1 space-y-2">
				<div className="flex items-center gap-3 flex-wrap">
					<h1 className="font-serif text-xl">Gallery</h1>
					<KindToggle value={kind} onChange={setKind} />
					<span className="text-xs text-stone-400">
						drag to pan · pinch or scroll to zoom · tap a card
					</span>
				</div>
				<SchoolChips
					value={school}
					allLabel="Whole map"
					onChange={(id) => {
						setSchool(id);
						setFocus(null);
						if (id) {
							const [x] = pos[id];
							goal.current = { x, y: 0, dist: 70 };
						} else goal.current = { x: 0, y: -6, dist: 115 };
					}}
				/>
			</header>
			<div className="relative flex-1 min-h-0 flex flex-col md:flex-row">
				<div className="relative flex-1 min-h-0 min-w-0">
					<Canvas
						camera={{ position: [0, -6, 115], fov: 45, near: 2, far: 500 }}
						dpr={[1, 2]}
						onPointerMissed={() => setFocus(null)}
					>
						<color attach="background" args={["#1c1917"]} />
						<ambientLight intensity={1.6} />
						<directionalLight position={[5, 10, 40]} intensity={1.1} />
						<Controls goal={goal} />
						{/* era labels, readable when zoomed out */}
						{SCHOOLS.map((s) => {
							const f = BY_ID[s.founder ?? ""];
							return (
								<Text
									key={s.id}
									position={[
										pos[s.id][0],
										5 + ROW * (members(s.id).length + 0.2),
										0,
									]}
									fontSize={1.1}
									maxWidth={7.5}
									textAlign="center"
									anchorY="bottom"
									color="#d6c79a"
								>
									{`${s.name}\n${year(f?.born)}`}
								</Text>
							);
						})}
						{allEdges.map((e) => {
							if (!shown(e.a) || !shown(e.b)) return null;
							const on =
								!lit ||
								(lit.has(e.a) &&
									lit.has(e.b) &&
									(e.a === focus || e.b === focus));
							const color =
								on && lit ? "#FFD700" : e.gold ? "#b8962e" : "#8a8a8a";
							const opacity = lit ? (on ? 1 : 0.08) : 0.45;
							const [ax, ay] = pos[e.a];
							const [bx, by] = pos[e.b];
							return e.curve ? (
								<QuadraticBezierLine
									key={`${e.a}-${e.b}`}
									start={[ax - 2.5, ay, -0.2]}
									end={[bx - 2.5, by, -0.2]}
									mid={[
										Math.min(ax, bx) - 3.2 - Math.abs(ay - by) * 0.04,
										(ay + by) / 2,
										-0.2,
									]}
									color={color}
									lineWidth={on && lit ? 3 : 1.5}
									transparent
									opacity={opacity}
								/>
							) : (
								<Line
									key={`${e.a}-${e.b}`}
									points={[
										[ax, ay, -0.2],
										[bx, by, -0.2],
									]}
									color={color}
									lineWidth={on && lit ? 3 : e.gold ? 2.5 : 1.5}
									transparent
									opacity={opacity}
								/>
							);
						})}
						<Suspense fallback={null}>
							{Object.entries(pos).map(([id, [x, y]]) =>
								shown(id) ? (
									<group
										key={id}
										position={[x, y, 0]}
										onClick={(e) => {
											e.stopPropagation();
											if (e.delta < 8) focusOn(id);
										}}
									>
										<GalleryCard
											card={BY_ID[id]}
											back={false}
											highlight={!!lit && lit.has(id)}
										/>
									</group>
								) : null,
							)}
						</Suspense>
					</Canvas>
				</div>
				{focus && (
					<div className="absolute md:static inset-x-0 bottom-0 max-h-[48%] md:max-h-none md:w-[380px] md:shrink-0 overflow-y-auto bg-stone-950/95 rounded-t-2xl md:rounded-none border-t md:border-t-0 md:border-l border-white/10 p-4 pb-16">
						<button
							type="button"
							onClick={() => setFocus(null)}
							className="float-right rounded-full bg-white/10 px-2 py-0.5 text-xs"
						>
							✕
						</button>
						<StudyPanel card={BY_ID[focus]} onSelect={focusOn} />
					</div>
				)}
			</div>
		</div>
	);
}

/** Pan/zoom controls (no rotation) plus a camera flight to a goal; a user gesture cancels it. */
function Controls({ goal }: { goal: React.MutableRefObject<Goal> }) {
	const ctl = useRef<React.ComponentRef<typeof OrbitControls>>(null);
	const cam = useThree((s) => s.camera);
	useFrame((_, dt) => {
		const g = goal.current;
		const c = ctl.current;
		if (!g || !c) return;
		const k = 1 - 0.003 ** dt;
		c.target.x += (g.x - c.target.x) * k;
		c.target.y += (g.y - c.target.y) * k;
		cam.position.x = c.target.x;
		cam.position.y = c.target.y;
		cam.position.z += (g.dist - cam.position.z) * k;
		c.update();
		if (
			Math.abs(g.x - c.target.x) < 0.05 &&
			Math.abs(g.y - c.target.y) < 0.05 &&
			Math.abs(g.dist - cam.position.z) < 0.1
		)
			goal.current = null;
	});
	return (
		<OrbitControls
			ref={ctl}
			makeDefault
			target={[0, -6, 0]}
			enableRotate={false}
			screenSpacePanning
			minDistance={8}
			maxDistance={180}
			mouseButtons={{
				LEFT: THREE.MOUSE.PAN,
				MIDDLE: THREE.MOUSE.DOLLY,
				RIGHT: THREE.MOUSE.PAN,
			}}
			touches={{ ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }}
			onStart={() => {
				goal.current = null;
			}}
		/>
	);
}
