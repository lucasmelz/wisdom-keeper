// PROTOTYPE, throwaway. Variant A, "Shelf + inspector": every Card on a scrolling 3D grid
// (all of them loaded at once, the phone stress test), filter chips on top. Tapping a card
// opens an inspector: the card alone, drag to rotate, tap to flip to its study back.
import { OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import type * as THREE from "three";
import { type GCard, useFilters } from "./data";
import {
	GalleryCard,
	KindToggle,
	SchoolChips,
	SpinCard,
	StudyPanel,
} from "./parts";

const CELL_W = 6; // world units: card 5 + gap
const CELL_H = 9; // card 7.5 + gap

export function VariantA() {
	const { filters, setFilters, visible } = useFilters();
	const [inspect, setInspect] = useState<string | null>(null);
	const scroller = useRef<HTMLDivElement>(null);
	const [size, setSize] = useState({ w: 800, h: 600 });

	useEffect(() => {
		const el = scroller.current;
		if (!el) return;
		const ro = new ResizeObserver(() =>
			setSize({ w: el.clientWidth, h: el.clientHeight }),
		);
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	const cols = size.w < 480 ? 3 : size.w < 900 ? 4 : size.w < 1300 ? 6 : 8;
	const zoom = size.w / (cols * CELL_W); // px per world unit
	const rows = Math.ceil(visible.length / cols);
	const contentH = rows * CELL_H * zoom + 80;
	const card = visible.find((c) => c.id === inspect);

	return (
		<div className="w-full h-full flex flex-col">
			<header className="px-4 pt-3 pb-2 space-y-2 bg-stone-950/80 border-b border-white/10">
				<div className="flex items-center gap-3 flex-wrap">
					<h1 className="font-serif text-xl">Gallery</h1>
					<KindToggle
						value={filters.kind}
						onChange={(kind) => setFilters({ ...filters, kind })}
					/>
					<span className="text-xs text-stone-400">{visible.length} cards</span>
				</div>
				<SchoolChips
					value={filters.school}
					onChange={(school) => setFilters({ ...filters, school })}
				/>
			</header>
			<div ref={scroller} className="flex-1 min-h-0 overflow-y-auto relative">
				<div className="sticky top-0 w-full" style={{ height: size.h }}>
					<Canvas dpr={[1, 2]}>
						<OrthographicCamera makeDefault position={[0, 0, 50]} zoom={zoom} />
						<ambientLight intensity={1.6} />
						<directionalLight position={[5, 10, 20]} intensity={1.2} />
						<ScrollCamera scroller={scroller} viewH={size.h} zoom={zoom} />
						<Suspense fallback={null}>
							{visible.map((c, i) => (
								<GridCard
									key={c.id}
									card={c}
									x={((i % cols) - (cols - 1) / 2) * CELL_W}
									y={-(Math.floor(i / cols) * CELL_H + CELL_H / 2 + 0.5)}
									onOpen={() => setInspect(c.id)}
								/>
							))}
						</Suspense>
					</Canvas>
				</div>
				<div style={{ height: Math.max(0, contentH - size.h) }} />
			</div>
			{card && (
				<Inspector
					card={card}
					list={visible}
					onClose={() => setInspect(null)}
					onSelect={(id) => {
						// a Combination may point outside the current filter: clear it
						if (!visible.some((c) => c.id === id))
							setFilters({ school: null, kind: null });
						setInspect(id);
					}}
				/>
			)}
		</div>
	);
}

function ScrollCamera({
	scroller,
	viewH,
	zoom,
}: {
	scroller: React.RefObject<HTMLDivElement | null>;
	viewH: number;
	zoom: number;
}) {
	const cam = useThree((s) => s.camera);
	useFrame(() => {
		const top = scroller.current?.scrollTop ?? 0;
		cam.position.y = -(top + viewH / 2) / zoom;
	});
	return null;
}

function GridCard({
	card,
	x,
	y,
	onOpen,
}: {
	card: GCard;
	x: number;
	y: number;
	onOpen: () => void;
}) {
	const ref = useRef<THREE.Group>(null);
	const [hover, setHover] = useState(false);
	useFrame((_, dt) => {
		const g = ref.current;
		if (!g) return;
		const k = 1 - 0.001 ** dt;
		g.position.x += (x - g.position.x) * k;
		g.position.y += (y - g.position.y) * k;
		const s = hover ? 1.06 : 1;
		g.scale.setScalar(g.scale.x + (s - g.scale.x) * k);
		g.rotation.y += ((hover ? 0.25 : 0) - g.rotation.y) * k;
	});
	return (
		<group
			ref={ref}
			position={[x, y, 0]}
			onPointerOver={(e) => {
				e.stopPropagation();
				setHover(true);
			}}
			onPointerOut={() => setHover(false)}
			onClick={(e) => {
				e.stopPropagation();
				if (e.delta < 8) onOpen();
			}}
		>
			<GalleryCard card={card} highlight={hover} back={false} />
		</group>
	);
}

function Inspector({
	card,
	list,
	onClose,
	onSelect,
}: {
	card: GCard;
	list: GCard[];
	onClose: () => void;
	onSelect: (id: string) => void;
}) {
	const [flips, setFlips] = useState(0);
	const i = list.findIndex((c) => c.id === card.id);
	const step = (d: number) =>
		onSelect(list[(i + d + list.length) % list.length].id);
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
			if (e.key === "f" || e.key === " ") setFlips((n) => n + 1);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onClose]);
	return (
		<div className="fixed inset-0 z-50 bg-stone-950 flex flex-col md:flex-row">
			<div className="relative h-[55%] md:h-full md:flex-1 min-w-0">
				<Canvas camera={{ position: [0, 0, 13], fov: 40 }} dpr={[1, 2]}>
					<ambientLight intensity={1.6} />
					<directionalLight position={[5, 10, 20]} intensity={1.2} />
					<Suspense fallback={null}>
						<SpinCard card={card} flips={flips} />
					</Suspense>
				</Canvas>
				<div className="absolute top-3 left-3 right-3 flex justify-between text-sm">
					<button
						type="button"
						onClick={onClose}
						className="rounded-full bg-white/10 px-3 py-1"
					>
						✕ Close
					</button>
					<span className="text-stone-400 self-center text-xs">
						drag to rotate · tap to flip
					</span>
				</div>
				<div className="absolute bottom-3 inset-x-0 flex justify-center gap-2 text-sm">
					<button
						type="button"
						onClick={() => step(-1)}
						className="rounded-full bg-white/10 px-3 py-1"
					>
						‹ Prev
					</button>
					<button
						type="button"
						onClick={() => setFlips((n) => n + 1)}
						className="rounded-full bg-amber-300 text-stone-900 px-3 py-1"
					>
						Flip
					</button>
					<button
						type="button"
						onClick={() => step(1)}
						className="rounded-full bg-white/10 px-3 py-1"
					>
						Next ›
					</button>
				</div>
			</div>
			<StudyPanel
				card={card}
				onSelect={onSelect}
				className="flex-1 md:flex-none md:shrink-0 md:w-[380px] overflow-y-auto p-4 pb-16 border-t md:border-t-0 md:border-l border-white/10"
			/>
		</div>
	);
}
