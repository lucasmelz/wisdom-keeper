// PROTOTYPE, throwaway. A stub of the Versus rules (issue #2), just enough to make the
// board prototype for "Versus board and 3D scene" (issue #8) playable. Not the real engine:
// no tests, mutable-ish, English only, Math.random seeded by nothing.
import { ideas, philosophers, schools } from "../../data/english/cards";

export type Kind = "philosopher" | "school" | "idea";

export type ProtoCard = {
	id: string;
	name: string;
	kind: Kind;
	description: string;
	image: string;
	backgroundImage?: string;
	fontColor?: string;
	/** The School this card is grouped under (a School groups under itself). */
	school: string;
	founder?: string;
	philosophers?: string[];
};

const slug = (s: string) =>
	s
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "");

export const CARDS: Record<string, ProtoCard> = {};
for (const p of philosophers)
	CARDS[slug(p.name)] = { ...p, id: slug(p.name), kind: "philosopher" };
for (const s of schools)
	CARDS[slug(s.name)] = {
		...s,
		id: slug(s.name),
		kind: "school",
		school: s.name,
	};
for (const i of ideas)
	CARDS[slug(i.name)] = { ...i, id: slug(i.name), kind: "idea" };

export const SCHOOL_NAMES = schools.map((s) => s.name);

export type ScoreEvent = {
	key: string;
	player: 0 | 1;
	points: number;
	cards: [string, string];
	reason: string;
	kind: "school" | "idea" | "complete";
};

export type Game = {
	deck: string[];
	agora: string[];
	hands: [string[], string[]];
	areas: [string[], string[]];
	scores: [number, number];
	turnsTaken: [number, number];
	turn: 0 | 1;
	phase: "draw" | "play";
	events: ScoreEvent[];
	lastEvents: ScoreEvent[];
	log: string[];
	over: boolean;
};

const shuffle = <T>(a: T[]) => {
	const b = [...a];
	for (let i = b.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[b[i], b[j]] = [b[j], b[i]];
	}
	return b;
};

export function newGame(): Game {
	const deck = shuffle(Object.keys(CARDS));
	const hands: [string[], string[]] = [deck.splice(0, 5), deck.splice(0, 5)];
	const agora = deck.splice(0, 3);
	const turn = Math.random() < 0.5 ? 0 : 1;
	return {
		deck,
		agora,
		hands,
		areas: [[], []],
		scores: [0, 0],
		turnsTaken: [0, 0],
		turn,
		phase: "draw",
		events: [],
		lastEvents: [],
		log: [turn === 0 ? "You go first." : "The Computer goes first."],
		over: false,
	};
}

/** The Combinations that playing `id` into `area` would form, with a human reason. */
export function combinationsFor(
	area: string[],
	id: string,
	player: 0 | 1,
): ScoreEvent[] {
	const c = CARDS[id];
	const out: ScoreEvent[] = [];
	const others = area.map((a) => CARDS[a]);
	const pair = (phil: ProtoCard, other: ProtoCard): ScoreEvent | null => {
		if (other.kind === "school" && phil.school === other.name) {
			const founder = other.founder === phil.name;
			return {
				key: `${phil.id}+${other.id}`,
				player,
				points: founder ? 3 : 2,
				cards: [phil.id, other.id],
				kind: "school",
				reason: founder
					? `${phil.name} founded the ${other.name} (2 + 1 founder)`
					: `${phil.name} belongs to the ${other.name}`,
			};
		}
		if (other.kind === "idea" && other.philosophers?.includes(phil.name)) {
			return {
				key: `${phil.id}+${other.id}`,
				player,
				points: 3,
				cards: [phil.id, other.id],
				kind: "idea",
				reason: `${phil.name} held "${other.name}"`,
			};
		}
		return null;
	};
	for (const o of others) {
		const e =
			c.kind === "philosopher"
				? pair(c, o)
				: o.kind === "philosopher"
					? pair(o, c)
					: null;
		if (e) out.push(e);
	}
	return out;
}

export const canDraw = (g: Game) => g.deck.length + g.agora.length > 0;

/** source: "deck" or an Agora index. */
export function draw(g: Game, source: "deck" | number): Game {
	if (g.over || g.phase !== "draw") return g;
	const n = structuredClone(g);
	let id: string | undefined;
	if (source === "deck") id = n.deck.shift();
	else {
		id = n.agora[source];
		n.agora.splice(source, 1);
		const refill = n.deck.shift();
		if (refill) n.agora.splice(source, 0, refill);
	}
	if (!id) return g;
	n.hands[n.turn].push(id);
	n.phase = "play";
	n.lastEvents = [];
	n.log.push(
		`${who(n.turn)} drew ${source === "deck" ? "from the Deck" : `${CARDS[id].name} from the Agora`}.`,
	);
	return n;
}

/** Play `id` (or pass with null), discard to 7, end the turn. */
export function play(g: Game, id: string | null): Game {
	if (g.over || g.phase !== "play") return g;
	const n = structuredClone(g);
	const p = n.turn;
	n.lastEvents = [];
	if (id) {
		const ev = combinationsFor(n.areas[p], id, p);
		n.hands[p] = n.hands[p].filter((h) => h !== id);
		n.areas[p].push(id);
		n.scores[p] += ev.reduce((s, e) => s + e.points, 0);
		n.events.push(...ev);
		n.lastEvents = ev;
		n.log.push(
			`${who(p)} played ${CARDS[id].name}${ev.length ? ` and scored ${ev.reduce((s, e) => s + e.points, 0)}` : ""}.`,
		);
	} else n.log.push(`${who(p)} played nothing.`);
	while (n.hands[p].length > 7) {
		const d = n.hands[p].shift() as string;
		n.log.push(`${who(p)} discarded ${CARDS[d].name} (hand limit 7).`);
	}
	n.turnsTaken[p]++;
	n.turn = p === 0 ? 1 : 0;
	n.phase = canDraw(n) ? "draw" : "play";
	if (!canDraw(n) && n.turnsTaken[0] === n.turnsTaken[1]) finish(n);
	return n;
}

function finish(n: Game) {
	n.over = true;
	for (const p of [0, 1] as const) {
		for (const s of schools) {
			const area = n.areas[p].map((a) => CARDS[a].name);
			if (
				area.includes(s.name) &&
				s.philosophers.every((ph) => area.includes(ph))
			) {
				const e: ScoreEvent = {
					key: `complete-${slug(s.name)}`,
					player: p,
					points: 5,
					cards: [slug(s.name), slug(s.name)],
					kind: "complete",
					reason: `Complete School: the ${s.name} with all its Philosophers`,
				};
				n.events.push(e);
				n.lastEvents.push(e);
				n.scores[p] += 5;
			}
		}
	}
	n.log.push(`Game over. You ${n.scores[0]}, Computer ${n.scores[1]}.`);
}

const who = (p: 0 | 1) => (p === 0 ? "You" : "The Computer");

/** Greedy stand-in for the Computer (issue #7): points now, then same-School potential. */
export function computerDraw(g: Game): "deck" | number {
	let best: "deck" | number = "deck";
	let bestVal = 0.5;
	g.agora.forEach((id, i) => {
		const v = value(g.areas[1], id);
		if (v > bestVal) {
			bestVal = v;
			best = i;
		}
	});
	return g.deck.length ? best : best === "deck" ? 0 : best;
}

export function computerPlay(g: Game): string | null {
	let best: string | null = null;
	let bestVal = 0;
	for (const id of g.hands[1]) {
		const v = value(g.areas[1], id);
		if (v > bestVal) {
			bestVal = v;
			best = id;
		}
	}
	return best ?? g.hands[1][0] ?? null;
}

function value(area: string[], id: string) {
	const now = combinationsFor(area, id, 1).reduce((s, e) => s + e.points, 0);
	const school = CARDS[id].school;
	const kin = area.filter((a) => CARDS[a].school === school).length;
	return now + kin * 0.4;
}
