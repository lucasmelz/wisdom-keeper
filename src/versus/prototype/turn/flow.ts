// PROTOTYPE, throwaway: turn flow for "Versus turn interface" (issue #15), on top of the board
// prototype's stub engine. Adds what the HUD needs: a real "Discard 1" step (never automatic,
// per issue #8), turn numbers on Combinations, the end-of-game tally with Complete School
// bonuses and the tiebreak (issue #2), and debug shortcuts to reach each screen fast.
import {
	CARDS,
	type Game,
	SCHOOL_NAMES,
	type ScoreEvent,
	canDraw,
	combinationsFor,
	draw as engineDraw,
	newGame,
} from "../engine";

export type Event = ScoreEvent & { turnNo: number };
export type Settings = {
	opponent: "computer" | "online";
	difficulty: "easy" | "normal" | "hard";
	fast: boolean;
};
export type TGame = Omit<Game, "phase" | "events" | "lastEvents"> & {
	phase: "draw" | "play" | "discard";
	events: Event[];
	lastEvents: Event[];
	/** Debug only: force the end screen into a tiebreak or a full draw. */
	demo?: "tiebreak" | "draw";
};

export const fresh = (): TGame => newGame() as TGame;

const turnNo = (g: TGame) => Math.max(...g.turnsTaken) + 1;

export function draw(g: TGame, s: "deck" | number): TGame {
	if (g.phase !== "draw") return g;
	return engineDraw(g as unknown as Game, s) as unknown as TGame;
}

export function play(g: TGame, id: string | null): TGame {
	if (g.over || g.phase !== "play") return g;
	const n = structuredClone(g);
	const p = n.turn;
	n.lastEvents = [];
	if (id) {
		const ev = combinationsFor(n.areas[p], id, p).map((e) => ({
			...e,
			turnNo: turnNo(n),
		}));
		n.hands[p] = n.hands[p].filter((h) => h !== id);
		n.areas[p].push(id);
		n.scores[p] += ev.reduce((s, e) => s + e.points, 0);
		n.events.push(...ev);
		n.lastEvents = ev;
	}
	if (n.hands[p].length > 7) {
		if (p === 0) {
			n.phase = "discard";
			return n;
		}
		while (n.hands[p].length > 7) n.hands[p].shift(); // the Computer discards at once
	}
	return endTurn(n);
}

export function discard(g: TGame, id: string): TGame {
	if (g.phase !== "discard" || !g.hands[g.turn].includes(id)) return g;
	const n = structuredClone(g);
	n.hands[n.turn] = n.hands[n.turn].filter((h) => h !== id);
	return n.hands[n.turn].length > 7 ? n : endTurn(n);
}

function endTurn(n: TGame): TGame {
	const p = n.turn;
	n.turnsTaken[p]++;
	n.turn = p === 0 ? 1 : 0;
	n.phase = canDraw(n as unknown as Game) ? "draw" : "play";
	if (!canDraw(n as unknown as Game) && n.turnsTaken[0] === n.turnsTaken[1])
		finish(n);
	return n;
}

function finish(n: TGame) {
	n.over = true;
	for (const p of [0, 1] as const) {
		for (const s of SCHOOL_NAMES) {
			const sid = Object.keys(CARDS).find(
				(k) => CARDS[k].kind === "school" && CARDS[k].name === s,
			) as string;
			const members = Object.keys(CARDS).filter(
				(k) => CARDS[k].kind === "philosopher" && CARDS[k].school === s,
			);
			if (
				n.areas[p].includes(sid) &&
				members.every((m) => n.areas[p].includes(m))
			) {
				const e: Event = {
					key: `complete-${sid}-${p}`,
					player: p,
					points: 5,
					cards: [sid, sid],
					kind: "complete",
					reason: "",
					turnNo: turnNo(n),
				};
				n.events.push(e);
				n.scores[p] += 5;
			}
		}
	}
}

/** Greedy stand-in for both seats (the real Computer is issue #7's heuristic). */
export function greedyStep(g: TGame): TGame {
	const p = g.turn;
	if (g.phase === "draw") {
		let best: "deck" | number = g.deck.length ? "deck" : 0;
		let bv = 0.5;
		g.agora.forEach((id, i) => {
			const v = combinationsFor(g.areas[p], id, p).length;
			if (v > bv) {
				bv = v;
				best = i;
			}
		});
		return draw(g, best);
	}
	if (g.phase === "discard") return discard(g, g.hands[p][0]);
	let best: string | null = g.hands[p][0] ?? null;
	let bv = -1;
	for (const id of g.hands[p]) {
		const v =
			combinationsFor(g.areas[p], id, p).reduce((s, e) => s + e.points, 0) +
			g.areas[p].filter((a) => CARDS[a].school === CARDS[id].school).length *
				0.4;
		if (v > bv) {
			bv = v;
			best = id;
		}
	}
	return play(g, best);
}

/** Debug: play both seats to the end instantly. */
export function autoplay(g: TGame): TGame {
	let n = g;
	for (let i = 0; i < 500 && !n.over; i++) n = greedyStep(n);
	return n;
}

/** Debug: put the human at 8 cards on their play step, so playing nothing triggers Discard 1. */
export function forceDiscard(g: TGame): TGame {
	const n = structuredClone(g);
	n.turn = 0;
	n.phase = "play";
	while (n.hands[0].length < 8 && n.deck.length) n.hands[0].push(n.deck.shift() as string);
	return n;
}

export type Side = {
	combos: Event[];
	comboPts: number;
	complete: Event[];
	total: number;
};
export type Summary = {
	sides: [Side, Side];
	winner: 0 | 1 | null;
	tiebreak: boolean;
};

export function summary(g: TGame): Summary {
	const side = (p: 0 | 1): Side => {
		const combos = g.events.filter((e) => e.player === p && e.kind !== "complete");
		const complete = g.events.filter((e) => e.player === p && e.kind === "complete");
		const comboPts = combos.reduce((s, e) => s + e.points, 0);
		return { combos, comboPts, complete, total: g.scores[p] };
	};
	const sides: [Side, Side] = [side(0), side(1)];
	if (g.demo) {
		const t = Math.max(sides[0].total, sides[1].total);
		sides[0].total = sides[1].total = t;
		if (g.demo === "draw")
			sides[1].combos = sides[0].combos.map(
				(e, i) => sides[1].combos[i] ?? { ...e, player: 1 },
			);
		if (g.demo === "tiebreak" && sides[0].combos.length === sides[1].combos.length)
			sides[1].combos = sides[1].combos.slice(1);
	}
	const [a, b] = sides;
	if (a.total !== b.total)
		return { sides, winner: a.total > b.total ? 0 : 1, tiebreak: false };
	if (a.combos.length !== b.combos.length)
		return {
			sides,
			winner: a.combos.length > b.combos.length ? 0 : 1,
			tiebreak: true,
		};
	return { sides, winner: null, tiebreak: true };
}
