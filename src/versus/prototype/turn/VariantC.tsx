// PROTOTYPE variant C, "On the table": no screen bars. Scores are plaques lying on the table at
// each player's edge, the opponent's Hand count sits by their face-down Hand, the reason for a
// Combination is written next to its gold line. One caption under your Hand says what to do.
// History is a short stack of chips on the left that opens into the full list. Setup is a row
// of choice cards dealt onto the table; the end of game keeps both Areas in view under a scroll.
import { Html } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import { Board, layout, reason } from "./Board";
import type { VariantProps } from "./TurnInterfacePrototype";
import { summary } from "./flow";
import { T, nm } from "./i18n";

export function VariantC(p: VariantProps) {
	const t = T[p.lang];
	const g = p.game;
	const [all, setAll] = useState(false);
	const places = useMemo(() => layout(g, null), [g]);
	const mine = g.turn === 0 && !g.over;
	const playing = p.screen === "game";

	const plaque = (pl: 0 | 1) => (
		<div
			className={`flex items-center gap-3 rounded-md border-2 px-3 py-1 font-serif shadow-lg ${
				g.turn === pl && !g.over ? "border-amber-300 bg-stone-900/90" : "border-stone-600 bg-stone-900/70"
			}`}
		>
			<span className="text-sm">{pl === 0 ? t.you : p.oppName}</span>
			<span className="text-3xl font-bold tabular-nums">{g.scores[pl]}</span>
		</div>
	);

	return (
		<div className="relative h-full w-full">
			<Board {...p} floatPoints={false}>
				{playing && (
					<>
						<Html position={[-6.6, 0, 3.2]} center>
							{plaque(0)}
						</Html>
						<Html position={[-6.6, 0, -6.6]} center>
							{plaque(1)}
						</Html>
						<Html position={[2.6, 0.6, -8.8]} center>
							<div className="whitespace-nowrap rounded-full bg-black/60 px-2 text-xs">
								{t.hand} {g.hands[1].length}
								{g.turn === 1 && !g.over && <span className="ml-1 animate-pulse">💭</span>}
							</div>
						</Html>
						{g.lastEvents.map((e) => {
							const a = places[e.cards[0]];
							const b = places[e.cards[1]];
							if (!a || !b) return null;
							return (
								<Html key={e.key} position={[(a.pos[0] + b.pos[0]) / 2 + 0.9, 0.6, (a.pos[2] + b.pos[2]) / 2]}>
									<div className="w-48 rounded bg-amber-100 px-2 py-1 font-serif text-xs text-stone-900 shadow-lg">
										<b className="text-base">+{e.points}</b> {reason(e, p.lang)}
									</div>
								</Html>
							);
						})}
					</>
				)}
			</Board>

			{playing && !g.over && (
				<>
					{/* The one caption, under your Hand */}
					<div className="pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 text-center">
						<div
							className={`rounded-full px-4 py-1.5 font-serif text-lg shadow-xl ${
								g.phase === "discard" && mine ? "bg-red-700" : mine ? "bg-amber-400 text-stone-900" : "bg-stone-800/90"
							}`}
						>
							{!mine
								? p.settings.opponent === "online"
									? t.opponentTurn
									: t.thinking
								: g.phase === "draw"
									? t.doDraw
									: g.phase === "play"
										? t.doPlay
										: t.doDiscard(g.hands[0].length - 7)}
						</div>
					</div>
					{mine && g.phase === "play" && (
						<button
							type="button"
							onClick={() => p.play(null)}
							className="absolute bottom-24 right-6 rounded-full border border-stone-500 bg-stone-900/80 px-4 py-2 font-serif"
						>
							{t.playNothing}
						</button>
					)}
					{g.phase === "discard" && (
						<div className="pointer-events-none absolute inset-0 shadow-[inset_0_-200px_160px_-80px_rgba(185,28,28,0.55)]" />
					)}

					{/* History chips, left edge */}
					<div className="absolute left-3 top-1/4 flex w-64 flex-col gap-1">
						{(all ? [...g.events].reverse() : g.events.slice(-5).reverse()).map((e, i) => (
							<div
								key={e.key}
								style={{ opacity: all ? 1 : 1 - i * 0.17 }}
								className={`rounded border-l-4 bg-stone-900/80 px-2 py-1 text-xs ${e.player === 0 ? "border-sky-400" : "border-rose-400"}`}
							>
								<b className="text-amber-300">+{e.points}</b> {reason(e, p.lang)}
							</div>
						))}
						{g.events.length === 0 && <div className="text-xs text-stone-400">{t.noCombos}</div>}
						{g.events.length > 5 && (
							<button type="button" onClick={() => setAll((x) => !x)} className="self-start text-xs text-amber-200 underline">
								{all ? "–" : `${t.history} (${g.events.length})`}
							</button>
						)}
					</div>
				</>
			)}

			{p.screen === "setup" && <SetupC {...p} />}
			{playing && g.over && <EndC {...p} />}
		</div>
	);
}

function SetupC(p: VariantProps) {
	const t = T[p.lang];
	const s = p.settings;
	const [room, setRoom] = useState(false);
	const start = useRef(p.start);
	start.current = p.start;
	useEffect(() => {
		if (!room) return;
		const id = setTimeout(() => start.current(), 3000);
		return () => clearTimeout(id);
	}, [room]);
	const card = (on: boolean, title: string, sub: string, onClick: () => void, big = true) => (
		<button
			type="button"
			onClick={onClick}
			className={`flex flex-col items-center justify-center rounded-xl border-4 bg-gradient-to-b from-amber-50 to-amber-200 p-3 text-center font-serif text-stone-900 shadow-2xl transition-transform ${
				big ? "h-64 w-44" : "h-36 w-28"
			} ${on ? "-translate-y-4 border-amber-500" : "border-stone-500 opacity-80 hover:-translate-y-1"}`}
		>
			<div className={big ? "text-2xl font-bold" : "text-lg font-bold"}>{title}</div>
			<div className="mt-2 text-xs">{sub}</div>
		</button>
	);
	return (
		<div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-black/50">
			<h1 className="font-serif text-4xl text-amber-100 drop-shadow">{t.versus}</h1>
			<div className="flex gap-6">
				{card(s.opponent === "computer", t.vsComputer, t.vsComputerSub, () => {
					p.setSettings({ ...s, opponent: "computer" });
					setRoom(false);
				})}
				{card(s.opponent === "online", t.online, t.onlineSub, () => p.setSettings({ ...s, opponent: "online" }))}
			</div>
			{s.opponent === "computer" ? (
				<>
					<div className="flex gap-3">
						{(["easy", "normal", "hard"] as const).map((d) =>
							card(s.difficulty === d, t[d], t[`${d}Hint` as "easyHint"], () => p.setSettings({ ...s, difficulty: d }), false),
						)}
					</div>
					<label className="flex items-center gap-2 font-serif text-amber-100">
						<input type="checkbox" checked={s.fast} onChange={(e) => p.setSettings({ ...s, fast: e.target.checked })} />
						{t.fastOpponent} <span className="text-xs opacity-70">· {t.fastHint}</span>
					</label>
				</>
			) : room ? (
				<div className="rounded bg-stone-900/90 p-4 text-sm">
					<div>{t.roomLink}</div>
					<code className="mt-1 block rounded bg-black/40 px-2 py-1">{location.origin}/#/room/wisdomkeeper-x7k2q9</code>
					<div className="mt-2 animate-pulse text-stone-400">{t.waiting}</div>
				</div>
			) : null}
			{!(s.opponent === "online" && room) && (
				<button
					type="button"
					onClick={() => (s.opponent === "online" ? setRoom(true) : p.start())}
					className="h-20 w-20 rounded-full border-4 border-amber-700 bg-amber-500 font-serif text-sm font-bold text-stone-900 shadow-2xl hover:scale-105"
				>
					{s.opponent === "online" ? t.createRoom : t.start}
				</button>
			)}
		</div>
	);
}

function EndC(p: VariantProps) {
	const t = T[p.lang];
	const s = summary(p.game);
	const head = s.winner === 0 ? t.youWin : s.winner === 1 ? t.youLose : t.draw;
	// Count the totals up, so the Complete School bonuses land visibly.
	const [k, setK] = useState(0);
	useEffect(() => {
		const id = setInterval(() => setK((x) => Math.min(1, x + 0.04)), 40);
		return () => clearInterval(id);
	}, []);
	const row = (pl: 0 | 1) => {
		const x = s.sides[pl];
		const shown = k < 0.6 ? Math.round((x.comboPts * k) / 0.6) : x.comboPts + (k >= 1 ? x.total - x.comboPts : 0);
		return (
			<div className="flex-1 text-center">
				<div className="text-sm">{pl === 0 ? t.you : p.oppName}</div>
				<div className="text-5xl font-bold tabular-nums">{shown}</div>
				<div className="text-xs">
					{x.combos.length} {t.combinations.toLowerCase()} · {x.comboPts}
				</div>
				<div className="mt-1 min-h-5 text-xs">
					{k >= 0.6 &&
						(x.complete.length
							? x.complete.map((e) => (
									<div key={e.key} className="font-bold text-amber-800">
										{nm(e.cards[0], p.lang)} +5
									</div>
								))
							: `${t.completeSchools}: ${t.none}`)}
				</div>
			</div>
		);
	};
	return (
		<div className="absolute left-1/2 top-6 w-[34rem] -translate-x-1/2 rounded-sm border-y-8 border-amber-800 bg-amber-100 px-6 py-4 font-serif text-stone-900 shadow-2xl">
			<div className="text-center text-xs uppercase tracking-widest">{t.gameOver}</div>
			<h1 className="text-center text-3xl font-bold">{head}</h1>
			<div className="mt-3 flex">{row(0)}{row(1)}</div>
			{s.tiebreak && k >= 1 && (
				<p className="mt-2 text-center text-sm italic">
					{s.winner === null ? t.tieDraw : t.tiebreak(s.sides[0].combos.length, s.sides[1].combos.length)}
				</p>
			)}
			<div className="mt-3 flex justify-center gap-2 text-sm">
				<button type="button" onClick={p.rematch} className="rounded bg-stone-900 px-6 py-2 font-bold text-amber-200">
					{t.rematch}
				</button>
				<button type="button" onClick={p.toSetup} className="rounded border border-stone-900 px-3">
					{t.changeSettings}
				</button>
				<button type="button" className="rounded border border-stone-900 px-3">
					{t.menu}
				</button>
			</div>
		</div>
	);
}
