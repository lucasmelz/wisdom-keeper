// PROTOTYPE variant A, "Across the table": a fixed perspective camera looking down at a
// table, like sitting at it. Opponent's Area across, yours near, Deck + Agora in the
// middle. Areas grouped in School columns (cards overlap so titles stay visible).
// Hand fanned in 3D in front of you. Input: click/tap to draw; click a Hand card to lift
// it, click again to play. Keyboard: D Deck, 1-3 Agora, 1-7 pick a Hand card, Enter play,
// P play nothing. Scoring: gold lines between the paired cards, "+n" over them, banner.
import { Html, Line } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useState } from "react";
import type { GameProps } from "./VersusBoardPrototype";
import { CARDS, type Game, SCHOOL_NAMES } from "./engine";
import { DeckStack, FACE_DOWN, FACE_UP, type Place, TweenCard } from "./parts";

const S = 0.26; // card scale: 1.3 x 1.95 world units
const DECK: Place = { pos: [-4.2, 0, -0.9], rot: FACE_DOWN, scale: S };

function layout(g: Game, selected: string | null) {
	const m: Record<string, Place> = {};
	g.agora.forEach((id, i) => {
		m[id] = { pos: [-1.9 + i * 1.6, 0.02, -0.9], rot: FACE_UP, scale: S };
	});
	for (const p of [0, 1] as const) {
		const cols = SCHOOL_NAMES.filter((s) =>
			g.areas[p].some((id) => CARDS[id].school === s),
		);
		cols.forEach((school, ci) => {
			const inCol = g.areas[p]
				.filter((id) => CARDS[id].school === school)
				// School card first, then Philosophers, then Ideas
				.sort(
					(a, b) =>
						["school", "philosopher", "idea"].indexOf(CARDS[a].kind) -
						["school", "philosopher", "idea"].indexOf(CARDS[b].kind),
				);
			const x = (ci - (cols.length - 1) / 2) * 1.55;
			inCol.forEach((id, k) => {
				const z = p === 0 ? 1.3 + k * 0.42 : -6.6 + k * 0.42;
				m[id] = { pos: [x, 0.02 + k * 0.01, z], rot: FACE_UP, scale: S };
			});
		});
	}
	// Your Hand: a fan facing the camera, near the bottom of the view.
	const h = g.hands[0];
	h.forEach((id, i) => {
		const t = i - (h.length - 1) / 2;
		const lift = id === selected ? 0.6 : 0;
		m[id] = {
			pos: [t * 1.0, 4.9 + lift * 0.6, 7.6 - Math.abs(t) * 0.04 - lift * 0.2],
			rot: [-0.95, 0, -t * 0.06],
			scale: S * 0.8,
		};
	});
	// Opponent's hidden Hand, far side, face down.
	g.hands[1].forEach((id, i) => {
		const t = i - (g.hands[1].length - 1) / 2;
		m[id] = {
			pos: [t * 0.7, 0.4, -8.8],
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
		const k = a < 1 ? 1.25 / a : 1; // back off on portrait screens
		camera.position.set(0, 13.5 * k, 10.5 * k);
		camera.lookAt(0, 0, -0.2);
	}, [camera, size]);
	return null;
}

export function VariantA({ game, draw, play }: GameProps) {
	const [selected, setSelected] = useState<string | null>(null);
	const myDraw = game.turn === 0 && game.phase === "draw" && !game.over;
	const myPlay = game.turn === 0 && game.phase === "play" && !game.over;
	const places = useMemo(() => layout(game, selected), [game, selected]);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (myDraw) {
				if (e.key === "d") draw("deck");
				const n = Number(e.key);
				if (n >= 1 && n <= game.agora.length) draw(n - 1);
			} else if (myPlay) {
				const n = Number(e.key);
				if (n >= 1 && n <= game.hands[0].length)
					setSelected(game.hands[0][n - 1]);
				if (e.key === "Enter" && selected) {
					play(selected);
					setSelected(null);
				}
				if (e.key === "p") play(null);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [myDraw, myPlay, game, selected, draw, play]);

	const ids = [
		...game.agora,
		...game.areas[0],
		...game.areas[1],
		...game.hands[0],
		...game.hands[1],
	];

	return (
		<div className="relative w-full h-full">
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
					{ids.map((id) => (
						<TweenCard
							key={id}
							id={id}
							place={places[id]}
							from={DECK}
							highlight={
								(myDraw && game.agora.includes(id)) ||
								id === selected ||
								game.lastEvents.some((e) => e.cards.includes(id))
							}
							onClick={() => {
								if (myDraw) {
									const i = game.agora.indexOf(id);
									if (i >= 0) draw(i);
								} else if (myPlay && game.hands[0].includes(id)) {
									if (selected === id) {
										play(id);
										setSelected(null);
									} else setSelected(id);
								}
							}}
						/>
					))}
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
										points={[
											[a.pos[0], 0.3, a.pos[2]],
											mid,
											[b.pos[0], 0.3, b.pos[2]],
										]}
										color="#ffd700"
										lineWidth={4}
									/>
									<Html position={mid} center>
										<div className="rounded-full bg-amber-400 px-2 text-stone-900 font-bold text-lg shadow-lg animate-bounce">
											+{e.points}
										</div>
									</Html>
								</group>
							);
						})}
				</Suspense>
				<Html position={[-4.2, 0, 0.5]} center>
					<div className="text-xs text-amber-100/80 whitespace-nowrap">
						Deck · {game.deck.length}
					</div>
				</Html>
				<Html position={[-0.3, 0, 0.5]} center>
					<div className="text-xs text-amber-100/80 whitespace-nowrap">
						Agora
					</div>
				</Html>
			</Canvas>

			{/* HUD */}
			<div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-3 text-sm">
				<div className="rounded bg-black/50 px-3 py-1">
					Computer <b className="text-lg">{game.scores[1]}</b> · Hand{" "}
					{game.hands[1].length}
				</div>
				<div className="rounded bg-black/50 px-3 py-1 text-center">
					{game.over
						? `Game over: ${game.scores[0] > game.scores[1] ? "you win" : game.scores[0] < game.scores[1] ? "the Computer wins" : "draw"}`
						: game.turn === 1
							? "Computer's turn…"
							: myDraw
								? "Draw: the Deck (D) or an Agora card (1-3)"
								: "Play a card: click it twice, or 1-7 then Enter. P plays nothing."}
				</div>
				<div className="rounded bg-black/50 px-3 py-1">
					You <b className="text-lg">{game.scores[0]}</b>
				</div>
			</div>
			{myPlay && (
				<div className="absolute bottom-14 right-3 flex gap-2">
					<button
						type="button"
						className="rounded bg-stone-700 px-3 py-2"
						onClick={() => play(null)}
					>
						Play nothing
					</button>
				</div>
			)}
			{game.lastEvents.length > 0 && (
				<div className="pointer-events-none absolute left-1/2 top-14 -translate-x-1/2 rounded-lg bg-amber-400/95 px-4 py-2 text-stone-900 shadow-xl">
					{game.lastEvents.map((e) => (
						<div key={e.key}>
							<b>+{e.points}</b> {e.player === 0 ? "" : "(Computer) "}
							{e.reason}
						</div>
					))}
				</div>
			)}
		</div>
	);
}
