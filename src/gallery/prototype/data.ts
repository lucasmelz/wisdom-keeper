// PROTOTYPE, throwaway: "Gallery experience" (issue #9).
// A stand-in for the card data model decided in "Card data model shared across modes"
// (issue #3): one list of Cards with slug ids, a kind, relationships, and signed birth years.
// English only. Built from v1's data so the prototype needs no data migration.
import { ideas, philosophers, schools } from "../../data/english/cards";
import { chronology } from "../../data/english/chronology";

export type Kind = "philosopher" | "school" | "idea";

export type GCard = {
	id: string;
	name: string;
	kind: Kind;
	description: string;
	image: string;
	backgroundImage?: string;
	fontColor?: string;
	/** The School id this Card belongs to (a School belongs to itself). */
	school: string;
	/** Signed year, BC negative (from v1's chronology). Philosophers only. */
	born?: number;
	founder?: string;
	/** Idea → its Philosopher ids. */
	philosophers?: string[];
};

const slug = (s: string) =>
	s
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "");

const bornByName: Record<string, number> = {};
for (const [year, names] of Object.entries(chronology))
	for (const n of names) bornByName[n] = -Number(year);

export const CARDS: GCard[] = [
	...schools.map((s) => ({
		...s,
		id: slug(s.name),
		kind: "school" as const,
		school: slug(s.name),
		founder: slug(s.founder),
		philosophers: undefined,
	})),
	...philosophers.map((p) => ({
		...p,
		id: slug(p.name),
		kind: "philosopher" as const,
		school: slug(p.school),
		born: bornByName[p.name],
	})),
	...ideas.map((i) => ({
		...i,
		id: slug(i.name),
		kind: "idea" as const,
		school: slug(i.school),
		philosophers: i.philosophers.map(slug),
	})),
];

export const BY_ID: Record<string, GCard> = Object.fromEntries(
	CARDS.map((c) => [c.id, c]),
);

/** Schools in a fixed order: by their founder's birth year. */
export const SCHOOLS = CARDS.filter((c) => c.kind === "school").sort(
	(a, b) =>
		(BY_ID[a.founder ?? ""]?.born ?? 0) - (BY_ID[b.founder ?? ""]?.born ?? 0),
);

export const members = (schoolId: string) =>
	CARDS.filter((c) => c.kind === "philosopher" && c.school === schoolId).sort(
		(a, b) => (a.born ?? 0) - (b.born ?? 0),
	);
export const ideasOf = (schoolId: string) =>
	CARDS.filter((c) => c.kind === "idea" && c.school === schoolId);

/** Every Card in study order: School, its Philosophers by birth, its Ideas. */
export const STUDY_ORDER: GCard[] = SCHOOLS.flatMap((s) => [
	s,
	...members(s.id),
	...ideasOf(s.id),
]);

export const year = (y?: number) =>
	y === undefined ? "" : y < 0 ? `c. ${-y} BC` : `c. AD ${y}`;

export const KIND_LABEL: Record<Kind, string> = {
	philosopher: "Philosopher",
	school: "School",
	idea: "Idea",
};

export type Combo = { with: GCard; points: number; reason: string };

/** The Combinations this Card can take part in, with Versus points (rules from issue #2). */
export function combinations(id: string): Combo[] {
	const c = BY_ID[id];
	const out: Combo[] = [];
	if (c.kind === "philosopher") {
		const s = BY_ID[c.school];
		const founder = s.founder === c.id;
		out.push({
			with: s,
			points: founder ? 3 : 2,
			reason: founder ? `founded the ${s.name}` : `belonged to the ${s.name}`,
		});
		for (const i of CARDS)
			if (i.kind === "idea" && i.philosophers?.includes(c.id))
				out.push({ with: i, points: 3, reason: `held "${i.name}"` });
	} else if (c.kind === "school") {
		for (const p of members(c.id)) {
			const founder = c.founder === p.id;
			out.push({
				with: p,
				points: founder ? 3 : 2,
				reason: founder ? "founder" : "member",
			});
		}
	} else {
		for (const pid of c.philosophers ?? [])
			out.push({ with: BY_ID[pid], points: 3, reason: "held this Idea" });
	}
	return out;
}

/** Everything a Card is related to, for highlighting. */
export const related = (id: string) =>
	new Set([id, BY_ID[id].school, ...combinations(id).map((x) => x.with.id)]);

// ---- filters, shared by every variant ----
import { useMemo, useState } from "react";

export type Filters = { school: string | null; kind: Kind | null };

export function useFilters() {
	const [filters, setFilters] = useState<Filters>({ school: null, kind: null });
	const visible = useMemo(
		() =>
			STUDY_ORDER.filter(
				(c) =>
					(!filters.school || c.school === filters.school) &&
					(!filters.kind || c.kind === filters.kind),
			),
		[filters],
	);
	return { filters, setFilters, visible };
}
