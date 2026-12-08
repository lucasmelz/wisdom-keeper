// PROTOTYPE, throwaway. Variant B, "School carousel": pick a School (or All) and its Cards
// stand on a 3D ring, in study order (School, Philosophers by birth, Ideas). Swipe or drag to
// spin, tap the front card to flip it to its study back, tap a side card to bring it forward.
// The study panel follows the front card; a Combination jumps the ring to that card.
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import { BY_ID, type GCard, useFilters } from "./data";
import { GalleryCard, KindToggle, SchoolChips, StudyPanel } from "./parts";

const ARC = 6.2; // world units between neighbouring cards on the ring

export function VariantB() {
	const { filters, setFilters, visible } = useFilters();
	const [index, setIndex] = useState(0);
	const [flipped, setFlipped] = useState<string | null>(null);
	const pending = useRef<string | null>(null);
	const n = Math.max(1, visible.length);
	const i = ((index % n) + n) % n;
	const front = visible[i];

	// after a filter change, land on the requested card (or the first)
	// biome-ignore lint/correctness/useExhaustiveDependencies: on list change
	useEffect(() => {
		const want = pending.current;
		pending.current = null;
		const j = want ? visible.findIndex((c) => c.id === want) : 0;
		setIndex(Math.max(0, j));
		setFlipped(null);
	}, [visible]);

	const goTo = (id: string) => {
		const j = visible.findIndex((c) => c.id === id);
		if (j >= 0) {
			// shortest way round
			let d = j - i;
			if (d > n / 2) d -= n;
			if (d < -n / 2) d += n;
			setIndex(index + d);
			setFlipped(null);
		} else {
			pending.current = id;
			setFilters({ school: BY_ID[id].school, kind: null });
		}
	};

	return (
		<div className="w-full h-full flex flex-col">
			<header className="px-4 pt-3 pb-1 space-y-2">
				<div className="flex items-center gap-3 flex-wrap">
					<h1 className="font-serif text-xl">Gallery</h1>
					<KindToggle
						value={filters.kind}
						onChange={(kind) => setFilters({ ...filters, kind })}
					/>
				</div>
				<SchoolChips
					value={filters.school}
					allLabel="All 49"
					onChange={(school) => setFilters({ ...filters, school })}
				/>
			</header>
			<div className="flex-1 min-h-0 flex flex-col md:flex-row">
				<div className="relative flex-1 min-h-[300px] min-w-0">
					<Canvas camera={{ fov: 40, near: 2, far: 200 }} dpr={[1, 2]}>
						<ambientLight intensity={1.5} />
						<directionalLight position={[0, 10, 30]} intensity={1.3} />
						<fog attach="fog" args={["#1c1917", 20, 60]} />
						<Suspense fallback={null}>
							<Ring
								cards={visible}
								index={index}
								setIndex={setIndex}
								flipped={flipped}
								onTap={(c, j) =>
									j === i
										? setFlipped(flipped === c.id ? null : c.id)
										: goTo(c.id)
								}
							/>
						</Suspense>
					</Canvas>
					<div className="absolute bottom-2 inset-x-0 flex justify-center items-center gap-3 text-sm">
						<button
							type="button"
							onClick={() => {
								setIndex(index - 1);
								setFlipped(null);
							}}
							className="rounded-full bg-white/10 px-3 py-1"
						>
							‹
						</button>
						<span className="text-xs text-stone-400 tabular-nums">
							{i + 1} / {visible.length}
						</span>
						<button
							type="button"
							onClick={() => {
								setIndex(index + 1);
								setFlipped(null);
							}}
							className="rounded-full bg-white/10 px-3 py-1"
						>
							›
						</button>
					</div>
				</div>
				{front && (
					<StudyPanel
						card={front}
						onSelect={goTo}
						className="h-[38%] md:h-auto md:w-[380px] md:shrink-0 overflow-y-auto p-4 pb-16 border-t md:border-t-0 md:border-l border-white/10"
					/>
				)}
			</div>
		</div>
	);
}

function Ring({
	cards,
	index,
	setIndex,
	flipped,
	onTap,
}: {
	cards: GCard[];
	index: number;
	setIndex: (i: number) => void;
	flipped: string | null;
	onTap: (c: GCard, j: number) => void;
}) {
	const n = Math.max(1, cards.length);
	const step = (Math.PI * 2) / n;
	const radius = Math.max(7, (n * ARC) / (Math.PI * 2));
	const ring = useRef<THREE.Group>(null);
	const angle = useRef(index * step);
	const drag = useRef<{ x: number; a: number; moved: boolean } | null>(null);
	const idxRef = useRef(index);
	idxRef.current = index;

	useFrame((s, dt) => {
		s.camera.position.set(0, 1.2, radius + 17);
		s.camera.lookAt(0, 0, radius);
		if (!drag.current) {
			const k = 1 - 0.002 ** dt;
			angle.current += (index * step - angle.current) * k;
		}
		if (ring.current) ring.current.rotation.y = -angle.current;
	});

	// drag on the whole canvas spins the ring; release snaps to the nearest card
	const handlers = useMemo(
		() => ({
			onPointerDown: (e: { clientX: number }) => {
				drag.current = { x: e.clientX, a: angle.current, moved: false };
			},
		}),
		[],
	);
	useEffect(() => {
		const move = (e: PointerEvent) => {
			const d = drag.current;
			if (!d) return;
			const dx = e.clientX - d.x;
			if (Math.abs(dx) > 6) d.moved = true;
			angle.current = d.a - (dx / 140) * step;
		};
		const up = () => {
			const d = drag.current;
			if (!d) return;
			drag.current = null;
			if (d.moved) setIndex(Math.round(angle.current / step));
		};
		window.addEventListener("pointermove", move);
		window.addEventListener("pointerup", up);
		return () => {
			window.removeEventListener("pointermove", move);
			window.removeEventListener("pointerup", up);
		};
	}, [step, setIndex]);

	return (
		<>
			{/* an invisible plane so a drag can start anywhere, not only on a card */}
			<mesh position={[0, 0, radius - 4]} {...handlers}>
				<planeGeometry args={[400, 400]} />
				<meshBasicMaterial transparent opacity={0} depthWrite={false} />
			</mesh>
			<group ref={ring}>
				{cards.map((c, j) => (
					<RingCard
						key={c.id}
						card={c}
						angle={j * step}
						radius={radius}
						flipped={flipped === c.id}
						onPointerDown={handlers.onPointerDown}
						onTap={() => !drag.current?.moved && onTap(c, j)}
					/>
				))}
			</group>
		</>
	);
}

function RingCard({
	card,
	angle,
	radius,
	flipped,
	onTap,
	onPointerDown,
}: {
	card: GCard;
	angle: number;
	radius: number;
	flipped: boolean;
	onTap: () => void;
	onPointerDown: (e: { clientX: number }) => void;
}) {
	const flip = useRef<THREE.Group>(null);
	useFrame((_, dt) => {
		const g = flip.current;
		if (!g) return;
		const k = 1 - 0.002 ** dt;
		g.rotation.y += ((flipped ? Math.PI : 0) - g.rotation.y) * k;
	});
	return (
		<group
			position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]}
			rotation={[0, angle, 0]}
		>
			<group
				ref={flip}
				onPointerDown={(e) => onPointerDown(e)}
				onClick={(e) => {
					e.stopPropagation();
					if (e.delta < 8) onTap();
				}}
			>
				<GalleryCard card={card} />
			</group>
		</group>
	);
}
