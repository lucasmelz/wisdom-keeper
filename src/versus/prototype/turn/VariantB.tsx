// PROTOTYPE variant B, "Ledger sidebar": the table on the left, a parchment scoresheet always
// open on the right. Scores, the turn as a numbered checklist (Draw, Play, Discard), counts,
// and the full Combination ledger by turn, with the latest move boxed at the top instead of a
// floating banner. Discard 1 also lists your Hand in the ledger. Setup and end of game are
// full pages, not overlays: the end page is the ledger opened out.
import { useEffect, useRef, useState } from "react";
import { Board, reason } from "./Board";
import type { VariantProps } from "./TurnInterfacePrototype";
import { type Event, summary } from "./flow";
import { T, nm } from "./i18n";

const paper = "bg-[#f3e9d2] text-stone-900 font-serif";

export function VariantB(p: VariantProps) {
	if (p.screen === "setup") return <SetupB {...p} />;
	if (p.game.over) return <EndB {...p} />;
	const t = T[p.lang];
	const g = p.game;
	const mine = g.turn === 0;
	const byTurn = new Map<number, Event[]>();
	for (const e of g.events) byTurn.set(e.turnNo, [...(byTurn.get(e.turnNo) ?? []), e]);
	const step = (k: "draw" | "play" | "discard", n: number, label: string, hint: string) => {
		const order = ["draw", "play", "discard"];
		const done = mine && order.indexOf(g.phase) > order.indexOf(k);
		const now = mine && g.phase === k;
		return (
			<li className={`flex gap-2 py-1 ${now ? "" : "opacity-50"}`}>
				<span
					className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${
						done ? "bg-emerald-700 text-white" : now ? (k === "discard" ? "bg-red-700 text-white" : "bg-stone-900 text-amber-200") : "border border-stone-500"
					}`}
				>
					{done ? "✓" : n}
				</span>
				<span>
					<b>{label}</b>
					{now && <span className="block text-sm">{hint}</span>}
				</span>
			</li>
		);
	};

	return (
		<div className="flex h-full w-full">
			<div className="relative flex-1">
				<Board {...p} />
				{g.phase === "discard" && <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_rgba(220,38,38,0.6)]" />}
			</div>
			<aside className={`${paper} flex w-[22rem] flex-col border-l-4 border-stone-700 shadow-2xl`}>
				<div className="grid grid-cols-2 border-b-2 border-stone-700">
					{([0, 1] as const).map((pl) => (
						<div key={pl} className={`p-3 ${pl === 1 ? "border-l border-stone-400" : ""} ${g.turn === pl ? "bg-amber-200/60" : ""}`}>
							<div className="text-sm">{pl === 0 ? t.you : p.oppName}</div>
							<div className="text-4xl font-bold tabular-nums">{g.scores[pl]}</div>
							<div className="text-xs text-stone-600">
								{g.events.filter((e) => e.player === pl).length} {t.combinations.toLowerCase()}
							</div>
							{pl === 1 && (
								<div className="mt-1 flex items-center gap-0.5" title={`${t.hand} ${g.hands[1].length}`}>
									{g.hands[1].map((id) => (
										<span key={id} className="h-4 w-3 rounded-sm bg-stone-800" />
									))}
									<span className="ml-1 text-xs">{t.hand} {g.hands[1].length}</span>
								</div>
							)}
						</div>
					))}
				</div>

				<div className="border-b border-stone-400 p-3">
					<div className="flex justify-between text-xs uppercase tracking-wide text-stone-600">
						<span>{t.turnN(Math.max(...g.turnsTaken) + 1)}</span>
						<span>
							{t.deck} {g.deck.length} · {t.agora} {g.agora.length}
						</span>
					</div>
					{mine ? (
						<ol className="mt-2">
							{step("draw", 1, t.stepDraw, t.doDraw)}
							{step("play", 2, t.stepPlay, t.doPlay)}
							{g.phase === "discard" && step("discard", 3, t.discardTitle, t.discardBody)}
						</ol>
					) : (
						<div className="mt-2 animate-pulse italic">{p.settings.opponent === "online" ? t.opponentTurn : t.thinking}</div>
					)}
					{mine && g.phase === "play" && (
						<button type="button" onClick={() => p.play(null)} className="mt-2 w-full rounded border border-stone-700 py-1.5 hover:bg-stone-900/10">
							{t.playNothing} (P)
						</button>
					)}
					{mine && g.phase === "discard" && (
						<div className="mt-2 grid grid-cols-2 gap-1">
							{g.hands[0].map((id) => (
								<button key={id} type="button" onClick={() => p.discard(id)} className="truncate rounded border border-red-800 px-2 py-1 text-left text-xs hover:bg-red-800 hover:text-white">
									✕ {nm(id, p.lang)}
								</button>
							))}
						</div>
					)}
				</div>

				{g.lastEvents.length > 0 && (
					<div className="m-3 rounded border-2 border-amber-600 bg-amber-100 p-2 text-sm">
						{g.lastEvents.map((e) => (
							<div key={e.key}>
								<b>+{e.points}</b> {e.player === 1 ? `${p.oppName}: ` : ""}
								{reason(e, p.lang)}
							</div>
						))}
					</div>
				)}

				<div className="flex-1 overflow-y-auto px-3 pb-16">
					<div className="mb-1 text-xs uppercase tracking-wide text-stone-600">{t.history}</div>
					{g.events.length === 0 && <div className="text-sm italic text-stone-500">{t.noCombos}</div>}
					{[...byTurn.entries()].reverse().map(([n, evs]) => (
						<div key={n} className="border-t border-dotted border-stone-400 py-1">
							<div className="text-[10px] uppercase text-stone-500">{t.turnN(n)}</div>
							{evs.map((e) => (
								<div key={e.key} className={`flex gap-2 text-sm ${e.player === 1 ? "pl-6 text-rose-900" : "text-sky-900"}`}>
									<span className="flex-1">{reason(e, p.lang)}</span>
									<b>+{e.points}</b>
								</div>
							))}
						</div>
					))}
				</div>
				<div className="px-3 pb-12 text-[10px] text-stone-500">{t.keys}</div>
			</aside>
		</div>
	);
}

function SetupB(p: VariantProps) {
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
	const tile = (v: "computer" | "online", title: string, sub: string, icon: string) => (
		<button
			type="button"
			onClick={() => {
				p.setSettings({ ...s, opponent: v });
				setRoom(false);
			}}
			className={`flex-1 rounded-lg border-4 p-6 text-left ${s.opponent === v ? "border-stone-900 bg-amber-200/70" : "border-stone-400 opacity-70 hover:opacity-100"}`}
		>
			<div className="text-5xl">{icon}</div>
			<div className="mt-3 text-2xl font-bold">{title}</div>
			<div className="text-sm">{sub}</div>
		</button>
	);
	const link = `${location.origin}/#/room/wisdomkeeper-x7k2q9`;
	return (
		<div className={`${paper} flex h-full w-full flex-col items-center justify-center p-10`}>
			<h1 className="text-5xl font-bold">{t.versus}</h1>
			<div className="mt-2 text-stone-600">{t.playAgainst}</div>
			<div className="mt-6 flex w-full max-w-3xl gap-6">
				{tile("computer", t.vsComputer, t.vsComputerSub, "⚙︎")}
				{tile("online", t.online, t.onlineSub, "✉︎")}
			</div>
			<div className="mt-6 w-full max-w-3xl rounded-lg border-2 border-stone-400 p-5">
				{s.opponent === "computer" ? (
					<div className="grid grid-cols-[auto_1fr] items-start gap-x-6 gap-y-4">
						<div className="font-bold">{t.difficulty}</div>
						<div className="flex flex-col gap-1">
							{(["easy", "normal", "hard"] as const).map((d) => (
								<label key={d} className="flex items-baseline gap-2">
									<input type="radio" checked={s.difficulty === d} onChange={() => p.setSettings({ ...s, difficulty: d })} />
									<b className="w-20">{t[d]}</b>
									<span className="text-sm text-stone-600">{t[`${d}Hint` as "easyHint"]}</span>
								</label>
							))}
						</div>
						<div className="font-bold">{t.fastOpponent}</div>
						<label className="flex items-baseline gap-2">
							<input type="checkbox" checked={s.fast} onChange={(e) => p.setSettings({ ...s, fast: e.target.checked })} />
							<span className="text-sm text-stone-600">{t.fastHint}</span>
						</label>
					</div>
				) : room ? (
					<div>
						<div>{t.roomLink}</div>
						<div className="mt-1 flex gap-2">
							<code className="flex-1 truncate rounded bg-stone-900/10 px-2 py-1.5">{link}</code>
							<button type="button" className="rounded border border-stone-700 px-3">{t.copy}</button>
						</div>
						<div className="mt-3 animate-pulse italic">{t.waiting}</div>
					</div>
				) : (
					<div className="text-stone-600">{t.onlineSub}</div>
				)}
			</div>
			<div className="mt-6 flex items-center gap-4">
				{!(s.opponent === "online" && room) && (
					<button
						type="button"
						onClick={() => (s.opponent === "online" ? setRoom(true) : p.start())}
						className="rounded-lg bg-stone-900 px-10 py-3 text-xl font-bold text-amber-200"
					>
						{s.opponent === "online" ? t.createRoom : t.start}
					</button>
				)}
				<span className="text-sm text-stone-600">{t.firstRandom}</span>
			</div>
		</div>
	);
}

function EndB(p: VariantProps) {
	const t = T[p.lang];
	const s = summary(p.game);
	const head = s.winner === 0 ? t.youWin : s.winner === 1 ? t.youLose : t.draw;
	return (
		<div className={`${paper} flex h-full w-full flex-col p-8 pb-16`}>
			<div className="text-center">
				<div className="text-sm uppercase tracking-widest text-stone-600">{t.gameOver}</div>
				<h1 className="text-5xl font-bold">{head}</h1>
				{s.tiebreak && (
					<p className="mt-1 italic">{s.winner === null ? t.tieDraw : t.tiebreak(s.sides[0].combos.length, s.sides[1].combos.length)}</p>
				)}
			</div>
			<div className="mt-6 grid min-h-0 flex-1 grid-cols-2 gap-8">
				{([0, 1] as const).map((pl) => {
					const x = s.sides[pl];
					return (
						<div key={pl} className={`flex min-h-0 flex-col rounded-lg border-4 p-4 ${s.winner === pl ? "border-amber-600" : "border-stone-400"}`}>
							<div className="flex items-baseline justify-between border-b-2 border-stone-700 pb-1">
								<b className="text-xl">{pl === 0 ? t.you : p.oppName}</b>
								<span className="text-5xl font-bold tabular-nums">{x.total}</span>
							</div>
							<div className="mt-2 min-h-0 flex-1 overflow-y-auto text-sm">
								<div className="text-xs uppercase text-stone-600">
									{t.combosPts} · {x.combos.length}
								</div>
								{x.combos.map((e) => (
									<div key={e.key} className="flex justify-between border-b border-dotted border-stone-300 py-0.5">
										<span>{reason(e, p.lang)}</span>
										<b>+{e.points}</b>
									</div>
								))}
								<div className="mt-3 text-xs uppercase text-stone-600">{t.completeSchools}</div>
								{x.complete.length === 0 && <div className="italic text-stone-500">{t.none}</div>}
								{x.complete.map((e) => (
									<div key={e.key} className="flex justify-between font-bold">
										<span>{nm(e.cards[0], p.lang)}</span>
										<span>+5</span>
									</div>
								))}
							</div>
							<div className="mt-2 flex justify-between border-t-2 border-stone-700 pt-1 text-sm">
								<span>
									{t.combosPts} {x.comboPts} + {t.completeSchools} {x.complete.length * 5}
								</span>
								<b>= {x.total}</b>
							</div>
						</div>
					);
				})}
			</div>
			<div className="mt-6 flex justify-center gap-3">
				<button type="button" onClick={p.rematch} className="rounded-lg bg-stone-900 px-10 py-3 text-xl font-bold text-amber-200">
					{t.rematch}
				</button>
				<button type="button" onClick={p.toSetup} className="rounded-lg border-2 border-stone-900 px-6">
					{t.changeSettings}
				</button>
				<button type="button" className="rounded-lg border-2 border-stone-900 px-6">
					{t.menu}
				</button>
			</div>
		</div>
	);
}
