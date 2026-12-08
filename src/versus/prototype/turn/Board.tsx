// PROTOTYPE, throwaway: the chosen board (variant A, "Across the table", issue #8) with its
// HUD removed, so each turn-interface variant (issue #15) can wrap its own around it.
// Adds the "Discard 1" step: Hand cards get a red edge and a tap discards.
import { Html, Line } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { type ReactNode, Suspense, useEffect, useMemo } from "react";
import { CARDS, SCHOOL_NAMES } from "../engine";
import { DeckStack, FACE_DOWN, FACE_UP, type Place, TweenCard } from "../parts";
import type { TGame } from "./flow";
import { type Lang, T, cardText, nm } from "./i18n";

const S = 0.26;
export const DECK: Place = { pos: [-4.2, 0, -0.9], rot: FACE_DOWN, scale: S };
export const AREA_Z = { me: 1.0, them: -6.9 };
export const OPP_HAND: [number, number, number] = [0, 0.4, -8.8];

export function layout(g: TGame, selected: string | null) {
	const m: Record<string, Place> = {};
	g.agora.forEach((id, i) => {
		m[id] = { pos: [-1.9 + i * 1.6, 0.02, -0.9], rot: FACE_UP, scale: S };
	});
	for (const p of [0, 1] as const) {
		const cols = SCHOOL_NAMES.filter((s) =>
			g.areas[p].some((id) => CARDS[id].school === s),
		);
		cols.forEach((school, ci) => {
			const order = ["school", "philosopher", "idea"];
			const inCol = g.areas[p]
				.filter((id) => CARDS[id].school === school)
				.sort(
					(a, b) => order.indexOf(CARDS[a].kind) - order.indexOf(CARDS[b].kind),
				);
			const x = (ci - (cols.length - 1) / 2) * 1.55;
			inCol.forEach((id, k) => {
				const z = p === 0 ? 1.3 + k * 0.42 : -6.6 + k * 0.42;
				m[id] = { pos: [x, 0.02 + k * 0.01, z], rot: FACE_UP, scale: S };
			});
		});
	}
	const h = g.hands[0];
	h.forEach((id, i) => {
		const t = i - (h.length - 1) / 2;
		const lift = id === selected ? 0.6 : 0;
		m[id] = {
			pos: [t * 0.95, 4.9 + lift * 0.6, 7.6 - Math.abs(t) * 0.04 - lift * 0.2],
			rot: [-0.95, 0, -t * 0.06],
			scale: S * 0.8,
		};
	});
	g.hands[1].forEach((id, i) => {
		const t = i - (g.hands[1].length - 1) / 2;
		m[id] = {
			pos: [OPP_HAND[0] + t * 0.7, OPP_HAND[1], OPP_HAND[2]],
			rot: [Math.PI / 2 - 0.4, 0, Math.PI - t * 0.08],
			scale: S * 0.8,
		};
	});
	return m;
}

function Rig() {
	const { camera, size } = useThree();
	useEffect(() => {
		const a = size.width / size.height;
		const k = a < 1.4 ? 1.4 / a : 1;
		camera.position.set(0, 13.5 * k, 10.5 * k);
		camera.lookAt(0, 0, -0.2);
	}, [camera, size]);
	return null;
}

export type BoardProps = {
	game: TGame;
	lang: Lang;
	selected: string | null;
	setSelected: (id: string | null) => void;
	draw: (s: "deck" | number) => void;
	play: (id: string | null) => void;
	discard: (id: string) => void;
	/** Hide the in-scene "Deck · n" / "Agora" labels (a variant shows them elsewhere). */
	quietLabels?: boolean;
	/** Extra in-scene overlays (variant C puts the scores on the table). */
	children?: ReactNode;
	/** Show the floating "+n" over new Combinations. */
	floatPoints?: boolean;
};

export function Board(props: BoardProps) {
	const { game, lang, selected, setSelected, draw, play, discard } = props;
	const t = T[lang];
	const myDraw = game.turn === 0 && game.phase === "draw" && !game.over;
	const myPlay = game.turn === 0 && game.phase === "play" && !game.over;
	const myDiscard = game.turn === 0 && game.phase === "discard";
	const places = useMemo(() => layout(game, selected), [game, selected]);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const n = Number(e.key);
			if (myDraw) {
				if (e.key === "d") draw("deck");
				if (n >= 1 && n <= game.agora.length) draw(n - 1);
			} else if (myPlay || myDiscard) {
				if (n >= 1 && n <= game.hands[0].length) setSelected(game.hands[0][n - 1]);
				if (e.key === "Enter" && selected) {
					myPlay ? play(selected) : discard(selected);
					setSelected(null);
				}
				if (e.key === "p" && myPlay) play(null);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [myDraw, myPlay, myDiscard, game, selected, draw, play, discard, setSelected]);

	const ids = [
		...game.agora,
		...game.areas[0],
		...game.areas[1],
		...game.hands[0],
		...game.hands[1],
	];

	return (
		<Canvas camera={{ fov: 42 }} style={{ touchAction: "none" }}>
			<Rig />
			<color attach="background" args={["#2b1d14"]} />
			<ambientLight intensity={2.2} />
			<directionalLight position={[3, 10, 5]} intensity={1.5} />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -1.5]}>
				<planeGeometry args={[30, 24]} />
				<meshStandardMaterial color="#5a3b22" />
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
					const inHand = game.hands[0].includes(id);
					return (
						<TweenCard
							key={id}
							id={id}
							text={cardText(id, lang)}
							place={places[id]}
							from={DECK}
							highlight={
								(myDraw && game.agora.includes(id)) ||
								id === selected ||
								(myDiscard && inHand) ||
								game.lastEvents.some((e) => e.cards.includes(id))
							}
							onClick={() => {
								if (myDraw) {
									const i = game.agora.indexOf(id);
									if (i >= 0) draw(i);
								} else if (myDiscard && inHand) {
									discard(id);
									setSelected(null);
								} else if (myPlay && inHand) {
									if (selected === id) {
										play(id);
										setSelected(null);
									} else setSelected(id);
								}
							}}
						/>
					);
				})}
				{/* "+n" previews on Hand cards during your play step (issue #8) */}
				{myPlay &&
					game.hands[0].map((id) => {
						const pts = previewPoints(game, id);
						const p = places[id];
						if (!pts || !p) return null;
						return (
							<Html key={`pv-${id}`} position={[p.pos[0], p.pos[1] + 1.0, p.pos[2] - 0.5]} center>
								<div className="pointer-events-none rounded-full bg-amber-400 px-1.5 text-xs font-bold text-stone-900">
									+{pts}
								</div>
							</Html>
						);
					})}
				{myDiscard &&
					game.hands[0].map((id) => {
						const p = places[id];
						return (
							<Html key={`x-${id}`} position={[p.pos[0], p.pos[1] + 1.0, p.pos[2] - 0.5]} center>
								<div className="pointer-events-none rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">
									✕
								</div>
							</Html>
						);
					})}
				{game.lastEvents
					.filter((e) => e.kind !== "complete")
					.map((e) => {
						const a = places[e.cards[0]];
						const b = places[e.cards[1]];
						if (!a || !b) return null;
						const mid: [number, number, number] = [
							(a.pos[0] + b.pos[0]) / 2,
							0.6,
							(a.pos[2] + b.pos[2]) / 2,
						];
						return (
							<group key={e.key}>
								<Line
									points={[[a.pos[0], 0.3, a.pos[2]], mid, [b.pos[0], 0.3, b.pos[2]]]}
									color="#ffd700"
									lineWidth={4}
								/>
								{props.floatPoints !== false && (
									<Html position={mid} center>
										<div className="rounded-full bg-amber-400 px-2 text-lg font-bold text-stone-900 shadow-lg">
											+{e.points}
										</div>
									</Html>
								)}
							</group>
						);
					})}
			</Suspense>
			{!props.quietLabels && (
				<>
					<Html position={[-4.2, 0, 0.5]} center>
						<div className="whitespace-nowrap text-xs text-amber-100/80">
							{t.deck} · {game.deck.length}
						</div>
					</Html>
					<Html position={[-0.3, 0, 0.5]} center>
						<div className="whitespace-nowrap text-xs text-amber-100/80">{t.agora}</div>
					</Html>
				</>
			)}
			{props.children}
		</Canvas>
	);
}

export function previewPoints(g: TGame, id: string) {
	let pts = 0;
	for (const a of g.areas[0]) {
		const [phil, other] =
			CARDS[id].kind === "philosopher" ? [CARDS[id], CARDS[a]] : [CARDS[a], CARDS[id]];
		if (phil.kind !== "philosopher") continue;
		if (other.kind === "school" && other.name === phil.school)
			pts += other.founder === phil.name ? 3 : 2;
		if (other.kind === "idea" && other.philosophers?.includes(phil.name)) pts += 3;
	}
	return pts;
}

/** The banner reason for an event, in the chosen language. */
export function reason(e: { kind: string; cards: [string, string] }, lang: Lang) {
	const t = T[lang];
	if (e.kind === "complete") return t.reasonComplete(nm(e.cards[0], lang));
	const [p, o] = e.cards;
	if (e.kind === "idea") return t.reasonIdea(nm(p, lang), nm(o, lang));
	return CARDS[o].founder === CARDS[p].name
		? t.reasonFounder(nm(p, lang), nm(o, lang))
		: t.reasonSchool(nm(p, lang), nm(o, lang));
}
