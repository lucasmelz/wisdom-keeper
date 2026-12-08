// PROTOTYPE variant A, "Scoreboard bar + history drawer": a thin bar across the top with
// both scores at the ends and the turn status (step chips + one instruction) in the middle.
// The Combination history hides in a drawer on the right (H or the tab). Setup and end of
// game are modal cards over the dimmed table.
import { useEffect, useRef, useState } from "react";
import { Board, reason } from "./Board";
import type { VariantProps } from "./TurnInterfacePrototype";
import { summary } from "./flow";
import { T, nm } from "./i18n";

export function VariantA(p: VariantProps) {
	const t = T[p.lang];
	const g = p.game;
	const [drawer, setDrawer] = useState(false);
	useEffect(() => {
		const k = (e: KeyboardEvent) => e.key === "h" && setDrawer((d) => !d);
		window.addEventListener("keydown", k);
		return () => window.removeEventListener("keydown", k);
	}, []);
	const mine = g.turn === 0 && !g.over;
	const combosOf = (pl: 0 | 1) =>
		g.events.filter((e) => e.player === pl && e.kind !== "complete").length;

	return (
		<div className="relative h-full w-full">
			<Board {...p} quietLabels />

			{p.screen === "game" && (
				<>
					{/* Top bar */}
					<div className="pointer-events-none absolute inset-x-0 top-0 grid grid-cols-[1fr_auto_1fr] items-center gap-4 bg-gradient-to-b from-black/80 to-black/30 px-4 py-2">
						<div className={`flex items-baseline gap-3 ${mine ? "" : "opacity-60"}`}>
							<span className="h-2.5 w-2.5 self-center rounded-full bg-sky-400" />
							<span className="font-semibold">{t.you}</span>
							<span className="text-3xl font-bold tabular-nums">{g.scores[0]}</span>
							<span className="text-xs text-stone-300">
								{combosOf(0)} {t.combinations.toLowerCase()}
							</span>
						</div>
						<div className="text-center">
							<div className="flex items-center justify-center gap-1 text-xs">
								{mine ? (
									<>
										<span className="mr-2 font-semibold text-amber-300">{t.yourTurn}</span>
										{(["draw", "play", ...(g.phase === "discard" ? ["discard"] : [])] as const).map(
											(s, i) => (
												<span key={s} className="flex items-center gap-1">
													{i > 0 && <span className="opacity-40">›</span>}
													<span
														className={`rounded-full px-2 py-0.5 ${
															g.phase === s
																? s === "discard"
																	? "bg-red-600 text-white"
																	: "bg-amber-400 text-stone-900"
																: "bg-white/10 text-stone-400"
														}`}
													>
														{s === "draw" ? t.stepDraw : s === "play" ? t.stepPlay : t.stepDiscard}
													</span>
												</span>
											),
										)}
									</>
								) : g.over ? (
									<span className="font-semibold">{t.gameOver}</span>
								) : (
									<span className="animate-pulse text-stone-300">
										{p.settings.opponent === "online" ? t.opponentTurn : t.thinking}
									</span>
								)}
							</div>
							<div className={`mt-1 text-sm ${g.phase === "discard" ? "text-red-300" : ""}`}>
								{mine &&
									(g.phase === "draw"
										? t.doDraw
										: g.phase === "play"
											? t.doPlay
											: t.doDiscard(g.hands[0].length - 7))}
							</div>
						</div>
						<div className={`flex items-baseline justify-end gap-3 ${mine ? "opacity-60" : ""}`}>
							<span className="text-xs text-stone-300">
								{t.hand} {g.hands[1].length} · {combosOf(1)} {t.combinations.toLowerCase()}
							</span>
							<span className="text-3xl font-bold tabular-nums">{g.scores[1]}</span>
							<span className="font-semibold">{p.oppName}</span>
							<span className="h-2.5 w-2.5 self-center rounded-full bg-rose-400" />
						</div>
					</div>

					{/* Deck count chip, next to the Deck */}
					<div className="pointer-events-none absolute left-[18%] top-[47%] rounded bg-black/60 px-2 py-0.5 text-xs">
						{t.deck} · {g.deck.length}
					</div>

					{/* Reason banner, stays until the next player acts (issue #8) */}
					{g.lastEvents.length > 0 && !g.over && (
						<div className="pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 rounded-lg bg-amber-400/95 px-4 py-2 text-stone-900 shadow-xl">
							{g.lastEvents.map((e) => (
								<div key={e.key}>
									<b>+{e.points}</b> {e.player === 1 ? `(${p.oppName}) ` : ""}
									{reason(e, p.lang)}
								</div>
							))}
						</div>
					)}

					{/* Discard 1: dim everything but the Hand */}
					{g.phase === "discard" && (
						<div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-transparent">
							<div className="absolute left-1/2 top-[30%] w-[26rem] -translate-x-1/2 rounded-xl border border-red-500 bg-stone-900/95 p-4 text-center shadow-2xl">
								<div className="text-xl font-bold text-red-300">{t.discardTitle}</div>
								<p className="mt-1 text-sm text-stone-300">{t.discardBody}</p>
								<div className="mt-2 text-xs text-stone-400">↓</div>
							</div>
						</div>
					)}

					{g.turn === 0 && g.phase === "play" && !g.over && (
						<button
							type="button"
							className="absolute bottom-16 right-4 rounded bg-stone-700 px-3 py-2 shadow hover:bg-stone-600"
							onClick={() => p.play(null)}
						>
							{t.playNothing} <span className="text-xs opacity-60">P</span>
						</button>
					)}
					<div className="pointer-events-none absolute bottom-16 left-4 text-xs text-stone-400">{t.keys} · H {t.history}</div>

					{/* History drawer */}
					<button
						type="button"
						onClick={() => setDrawer((d) => !d)}
						className={`absolute top-1/3 rounded-l-lg bg-stone-800/90 px-2 py-3 text-xs shadow transition-all [writing-mode:vertical-rl] ${drawer ? "right-80" : "right-0"}`}
					>
						{t.combinations} ({g.events.length})
					</button>
					<div
						className={`absolute bottom-0 top-14 w-80 overflow-y-auto bg-stone-900/95 p-3 shadow-2xl transition-all ${drawer ? "right-0" : "-right-80"}`}
					>
						<div className="mb-2 font-semibold">{t.history}</div>
						{g.events.length === 0 && <div className="text-sm text-stone-400">{t.noCombos}</div>}
						{[...g.events].reverse().map((e) => (
							<div key={e.key} className="flex gap-2 border-b border-white/5 py-1.5 text-sm">
								<span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${e.player === 0 ? "bg-sky-400" : "bg-rose-400"}`} />
								<span className="w-8 shrink-0 text-xs text-stone-500">{e.turnNo}</span>
								<span className="flex-1">{reason(e, p.lang)}</span>
								<b className="text-amber-300">+{e.points}</b>
							</div>
						))}
					</div>
				</>
			)}

			{p.screen === "setup" && <SetupA {...p} />}
			{p.screen === "game" && g.over && <EndA {...p} />}
		</div>
	);
}

function Seg<T extends string>({
	value,
	options,
	onChange,
}: {
	value: T;
	options: [T, string][];
	onChange: (v: T) => void;
}) {
	return (
		<div className="flex rounded-lg bg-black/40 p-1">
			{options.map(([v, label]) => (
				<button
					key={v}
					type="button"
					onClick={() => onChange(v)}
					className={`flex-1 rounded-md px-3 py-1.5 text-sm ${v === value ? "bg-amber-400 font-semibold text-stone-900" : "text-stone-300 hover:bg-white/10"}`}
				>
					{label}
				</button>
			))}
		</div>
	);
}

function SetupA(p: VariantProps) {
	const t = T[p.lang];
	const s = p.settings;
	const [room, setRoom] = useState(false);
	return (
		<div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
			<div className="w-[28rem] rounded-2xl bg-stone-800 p-6 shadow-2xl">
				<h1 className="mb-5 text-2xl font-bold">{t.versus}</h1>
				<label className="mb-1 block text-xs uppercase tracking-wide text-stone-400">{t.playAgainst}</label>
				<Seg
					value={s.opponent}
					options={[
						["computer", t.vsComputer],
						["online", t.online],
					]}
					onChange={(v) => {
						p.setSettings({ ...s, opponent: v });
						setRoom(false);
					}}
				/>
				{s.opponent === "computer" ? (
					<>
						<label className="mb-1 mt-4 block text-xs uppercase tracking-wide text-stone-400">{t.difficulty}</label>
						<Seg
							value={s.difficulty}
							options={[
								["easy", t.easy],
								["normal", t.normal],
								["hard", t.hard],
							]}
							onChange={(v) => p.setSettings({ ...s, difficulty: v })}
						/>
						<p className="mt-1 text-xs text-stone-400">
							{s.difficulty === "easy" ? t.easyHint : s.difficulty === "normal" ? t.normalHint : t.hardHint}
						</p>
						<label className="mt-4 flex items-center gap-3 text-sm">
							<input type="checkbox" checked={s.fast} onChange={(e) => p.setSettings({ ...s, fast: e.target.checked })} />
							<span>
								{t.fastOpponent}
								<span className="block text-xs text-stone-400">{t.fastHint}</span>
							</span>
						</label>
						<button type="button" onClick={p.start} className="mt-6 w-full rounded-lg bg-amber-400 py-2.5 font-bold text-stone-900">
							{t.start}
						</button>
					</>
				) : room ? (
					<RoomBox {...p} />
				) : (
					<button type="button" onClick={() => setRoom(true)} className="mt-6 w-full rounded-lg bg-amber-400 py-2.5 font-bold text-stone-900">
						{t.createRoom}
					</button>
				)}
				<p className="mt-3 text-center text-xs text-stone-500">{t.firstRandom}</p>
			</div>
		</div>
	);
}

export function RoomBox(p: VariantProps) {
	const t = T[p.lang];
	const link = `${location.origin}/#/room/wisdomkeeper-x7k2q9`;
	// Fake: the friend "joins" after 3 s and the game starts automatically (issue #6).
	const start = useRef(p.start);
	start.current = p.start;
	useEffect(() => {
		const id = setTimeout(() => start.current(), 3000);
		return () => clearTimeout(id);
	}, []);
	return (
		<div className="mt-4 text-sm">
			<div className="mb-1">{t.roomLink}</div>
			<div className="flex gap-2">
				<code className="flex-1 truncate rounded bg-black/40 px-2 py-1.5 text-xs">{link}</code>
				<button type="button" className="rounded bg-white/15 px-3" onClick={() => navigator.clipboard?.writeText(link)}>
					{t.copy}
				</button>
			</div>
			<div className="mt-3 animate-pulse text-stone-400">{t.waiting}</div>
		</div>
	);
}

function EndA(p: VariantProps) {
	const t = T[p.lang];
	const s = summary(p.game);
	const [a, b] = s.sides;
	const head = s.winner === 0 ? t.youWin : s.winner === 1 ? t.youLose : t.draw;
	return (
		<div className="absolute inset-0 flex items-center justify-center bg-black/60">
			<div className="w-[32rem] rounded-2xl bg-stone-800 p-6 shadow-2xl">
				<div className="text-xs uppercase tracking-wide text-stone-400">{t.gameOver}</div>
				<h1 className={`text-3xl font-bold ${s.winner === 0 ? "text-amber-300" : ""}`}>{head}</h1>
				<table className="mt-4 w-full text-sm">
					<thead>
						<tr className="text-stone-400">
							<th />
							<th className="text-right font-normal">{t.you}</th>
							<th className="text-right font-normal">{p.oppName}</th>
						</tr>
					</thead>
					<tbody>
						<tr className="border-t border-white/10">
							<td className="py-1.5">{t.combosPts}</td>
							<td className="text-right tabular-nums">
								{a.comboPts} <span className="text-xs text-stone-500">({a.combos.length})</span>
							</td>
							<td className="text-right tabular-nums">
								{b.comboPts} <span className="text-xs text-stone-500">({b.combos.length})</span>
							</td>
						</tr>
						<tr className="border-t border-white/10 align-top">
							<td className="py-1.5">{t.completeSchools}</td>
							{[a, b].map((x, i) => (
								<td key={i} className="text-right">
									{x.complete.length === 0 ? (
										<span className="text-stone-500">{t.none}</span>
									) : (
										x.complete.map((e) => (
											<div key={e.key}>
												{nm(e.cards[0], p.lang)} <b className="text-amber-300">+5</b>
											</div>
										))
									)}
								</td>
							))}
						</tr>
						<tr className="border-t-2 border-white/30 text-lg font-bold">
							<td className="py-2">{t.total}</td>
							<td className="text-right tabular-nums">{a.total}</td>
							<td className="text-right tabular-nums">{b.total}</td>
						</tr>
					</tbody>
				</table>
				{s.tiebreak && (
					<p className="mt-2 rounded bg-amber-400/10 p-2 text-sm text-amber-200">
						{s.winner === null ? t.tieDraw : t.tiebreak(a.combos.length, b.combos.length)}
					</p>
				)}
				<div className="mt-5 flex gap-2">
					<button type="button" onClick={p.rematch} className="flex-1 rounded-lg bg-amber-400 py-2.5 font-bold text-stone-900">
						{t.rematch}
					</button>
					<button type="button" onClick={p.toSetup} className="rounded-lg bg-white/10 px-4">
						{t.changeSettings}
					</button>
					<button type="button" className="rounded-lg bg-white/10 px-4">
						{t.menu}
					</button>
				</div>
			</div>
		</div>
	);
}
