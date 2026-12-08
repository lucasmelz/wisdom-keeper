// PROTOTYPE, throwaway. Small shared bits for the Gallery variants: the 3D card with a study
// back, a drag-to-rotate card, the HTML study panel and filter chips. Layout stays per variant.
import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import clsx from "clsx";
import { useEffect, useRef } from "react";
import type * as THREE from "three";
import Card from "../../components/Card";
import {
	BY_ID,
	type Filters,
	type GCard,
	KIND_LABEL,
	type Kind,
	SCHOOLS,
	combinations,
	year,
} from "./data";

/** v1's Card.tsx on the front, plus study facts drawn in 3D on its back. */
export function GalleryCard({
	card,
	highlight,
	back = true,
}: {
	card: GCard;
	highlight?: boolean;
	back?: boolean;
}) {
	return (
		<group>
			<Card
				title={card.name}
				description={card.description}
				imagePath={card.image}
				backgroundImage={card.backgroundImage}
				fontColor={card.fontColor}
				scale={1}
				isHoveringSlot={highlight}
			/>
			{back && <CardBack card={card} />}
		</group>
	);
}

function CardBack({ card }: { card: GCard }) {
	const school = BY_ID[card.school];
	const combos = combinations(card.id).slice(0, 7);
	const sub =
		card.kind === "school"
			? `School · founded by ${BY_ID[card.founder ?? ""]?.name ?? "?"}`
			: `${KIND_LABEL[card.kind]} · ${school.name}`;
	return (
		<group position={[0, 0, 0.115]} rotation={[0, Math.PI, 0]}>
			{/* an opaque plate in front of v1's "ϕ" back, so the study text reads cleanly */}
			<mesh position={[0, 0, -0.003]}>
				<planeGeometry args={[4.9, 7.4]} />
				<meshBasicMaterial color="#14110f" />
			</mesh>
			<Text
				position={[0, 3.25, 0]}
				fontSize={0.42}
				maxWidth={4.4}
				textAlign="center"
				anchorY="top"
				color="#f5e6b8"
				font="/assets/AguDisplay-Regular.ttf"
			>
				{card.name}
			</Text>
			<Text
				position={[0, 2.1, 0]}
				fontSize={0.24}
				maxWidth={4.4}
				textAlign="center"
				color="#bbb"
				font="/assets/DMSans_36pt-Regular.ttf"
			>
				{`${sub}${card.born ? `\nborn ${year(card.born)}` : ""}`}
			</Text>
			<Text
				position={[-2.1, 1.3, 0]}
				fontSize={0.26}
				anchorX="left"
				color="#FFD700"
				font="/assets/DMSans_36pt-Regular.ttf"
			>
				Combinations
			</Text>
			<Text
				position={[-2.1, 0.95, 0]}
				fontSize={0.22}
				maxWidth={4.3}
				anchorX="left"
				anchorY="top"
				lineHeight={1.35}
				color="white"
				font="/assets/DMSans_36pt-Regular.ttf"
			>
				{combos.length
					? combos.map((c) => `+${c.points}  ${c.with.name}`).join("\n")
					: "none"}
			</Text>
			<Text
				position={[0, -3.2, 0]}
				fontSize={0.18}
				maxWidth={4.4}
				textAlign="center"
				color="#777"
				font="/assets/DMSans_36pt-Regular.ttf"
			>
				study note goes here (studyText, empty for now)
			</Text>
		</group>
	);
}

/**
 * A single card you can drag to rotate (it snaps to front or back on release) and tap to flip.
 * `flips` bumps flip it from outside (a Flip button).
 */
export function SpinCard({ card, flips }: { card: GCard; flips: number }) {
	const ref = useRef<THREE.Group>(null);
	const target = useRef({ x: 0, y: 0 });
	const cur = useRef({ x: 0, y: 0 });
	const gl = useThree((s) => s.gl);

	// a new card starts face up
	// biome-ignore lint/correctness/useExhaustiveDependencies: reset on card change
	useEffect(() => {
		target.current = { x: 0, y: 0 };
		cur.current = { x: 0, y: -Math.PI * 0.5 };
	}, [card.id]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: flip on bump
	useEffect(() => {
		if (flips)
			target.current.y =
				Math.round(target.current.y / Math.PI) * Math.PI + Math.PI;
	}, [flips]);

	useEffect(() => {
		const el = gl.domElement;
		el.style.touchAction = "none";
		let d: {
			x: number;
			y: number;
			rx: number;
			ry: number;
			moved: boolean;
		} | null = null;
		const down = (e: PointerEvent) => {
			d = {
				x: e.clientX,
				y: e.clientY,
				rx: target.current.x,
				ry: target.current.y,
				moved: false,
			};
		};
		const move = (e: PointerEvent) => {
			if (!d) return;
			const dx = e.clientX - d.x;
			const dy = e.clientY - d.y;
			if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
			target.current.y = d.ry + dx * 0.012;
			target.current.x = Math.max(-0.7, Math.min(0.7, d.rx + dy * 0.008));
		};
		const up = () => {
			if (!d) return;
			const t = target.current;
			t.y = d.moved
				? Math.round(t.y / Math.PI) * Math.PI
				: Math.round(t.y / Math.PI) * Math.PI + Math.PI;
			t.x = 0;
			d = null;
		};
		el.addEventListener("pointerdown", down);
		window.addEventListener("pointermove", move);
		window.addEventListener("pointerup", up);
		return () => {
			el.removeEventListener("pointerdown", down);
			window.removeEventListener("pointermove", move);
			window.removeEventListener("pointerup", up);
		};
	}, [gl]);

	useFrame((s, dt) => {
		const k = 1 - 0.0008 ** dt;
		cur.current.x += (target.current.x - cur.current.x) * k;
		cur.current.y += (target.current.y - cur.current.y) * k;
		ref.current?.rotation.set(cur.current.x, cur.current.y, 0);
		if (ref.current)
			ref.current.position.y = Math.sin(s.clock.elapsedTime * 1.2) * 0.08;
	});

	return (
		<group ref={ref}>
			<GalleryCard card={card} />
		</group>
	);
}

/** HTML study information for one Card. Combinations are links to the other Card. */
export function StudyPanel({
	card,
	onSelect,
	className,
}: {
	card: GCard;
	onSelect: (id: string) => void;
	className?: string;
}) {
	const school = BY_ID[card.school];
	const combos = combinations(card.id);
	return (
		<div className={clsx("text-stone-100 space-y-3", className)}>
			<div>
				<div className="text-xs uppercase tracking-widest text-amber-300/80">
					{KIND_LABEL[card.kind]}
					{card.kind !== "school" && <> · {school.name}</>}
				</div>
				<h2 className="text-2xl font-serif">{card.name}</h2>
				{card.born && (
					<div className="text-sm text-stone-400">born {year(card.born)}</div>
				)}
				{card.kind === "school" && (
					<div className="text-sm text-stone-400">
						founded by {BY_ID[card.founder ?? ""]?.name}
					</div>
				)}
			</div>
			<p className="text-sm leading-relaxed text-stone-300">
				{card.description}
			</p>
			<div>
				<div className="text-xs uppercase tracking-widest text-amber-300/80 mb-1">
					Combinations in Versus
				</div>
				<ul className="space-y-1">
					{combos.map((c) => (
						<li key={c.with.id}>
							<button
								type="button"
								onClick={() => onSelect(c.with.id)}
								className="w-full text-left flex items-center gap-2 rounded-md bg-white/5 hover:bg-white/10 px-2 py-1.5 text-sm"
							>
								<img
									src={c.with.image}
									alt=""
									className="w-7 h-7 rounded object-cover"
								/>
								<span className="flex-1">
									{c.with.name}
									<span className="text-stone-400"> · {c.reason}</span>
								</span>
								<span className="font-mono text-amber-300">+{c.points}</span>
							</button>
						</li>
					))}
				</ul>
			</div>
			<p className="text-xs italic text-stone-500 border-t border-white/10 pt-2">
				Study note (studyText) goes here. Empty for now: writing new content is
				out of scope.
			</p>
		</div>
	);
}

export function SchoolChips({
	value,
	onChange,
	allLabel = "All Schools",
}: {
	value: string | null;
	onChange: (id: string | null) => void;
	allLabel?: string;
}) {
	return (
		<div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
			<Chip active={!value} onClick={() => onChange(null)}>
				{allLabel}
			</Chip>
			{SCHOOLS.map((s) => (
				<Chip
					key={s.id}
					active={value === s.id}
					onClick={() => onChange(s.id)}
					bg={s.backgroundImage}
				>
					{s.name.replace(" School", "")}
				</Chip>
			))}
		</div>
	);
}

export function KindToggle({
	value,
	onChange,
}: {
	value: Kind | null;
	onChange: (k: Kind | null) => void;
}) {
	const opts: [Kind | null, string][] = [
		[null, "All"],
		["philosopher", "Philosophers"],
		["school", "Schools"],
		["idea", "Ideas"],
	];
	return (
		<div className="inline-flex rounded-full bg-white/10 p-0.5 text-xs">
			{opts.map(([k, label]) => (
				<button
					type="button"
					key={label}
					onClick={() => onChange(k)}
					className={clsx(
						"rounded-full px-2.5 py-1",
						value === k ? "bg-amber-300 text-stone-900" : "text-stone-200",
					)}
				>
					{label}
				</button>
			))}
		</div>
	);
}

function Chip({
	active,
	onClick,
	bg,
	children,
}: {
	active: boolean;
	onClick: () => void;
	bg?: string;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			style={bg ? { backgroundImage: `url("${bg}")` } : undefined}
			className={clsx(
				"shrink-0 rounded-full px-3 py-1 text-xs bg-cover bg-center whitespace-nowrap border",
				active
					? "border-amber-300 ring-2 ring-amber-300/60"
					: "border-white/20 opacity-80",
				bg ? "text-white [text-shadow:0_1px_3px_#000]" : "bg-white/10",
			)}
		>
			{children}
		</button>
	);
}

export type FilterProps = {
	filters: Filters;
	setFilters: (f: Filters) => void;
	visible: GCard[];
};
