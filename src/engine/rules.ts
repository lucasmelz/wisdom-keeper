import type { CardId, Catalog, Combination } from "../cards";

// The rules config: the tunable numbers of Versus mode in one place, so
// balancing needs no code changes. Rules themselves follow issue #2; changing
// the turn structure, which Combinations score, the end condition or the tiebreak
// reopens it.

/** The bonus for each Complete School at the end of the game. */
type CompleteSchoolBonus =
	/** The same bonus for every School. */
	| { kind: "flat"; points: number }
	/** A bonus that grows with the School: `points` per Philosopher. */
	| { kind: "perPhilosopher"; points: number };

/** What the side that goes second gets, from a fixed menu. */
type SecondPlayerCompensation =
	| { kind: "none" }
	/** One more Card in the starting Hand. */
	| { kind: "extraCard" }
	/** A draw from the Agora before the first player's first turn. */
	| { kind: "agoraFirstDraw" }
	/** Points added to the final score. */
	| { kind: "extraPoints"; points: number };

/** How one Computer difficulty plays. */
type ComputerSettings = {
	/**
	 * How much each option's value is scaled at random, from 0 (none) to 1
	 * (anywhere from nothing to double). Kept at most 1 so that an option worth
	 * nothing never beats a useful one.
	 */
	noise: number;
	/**
	 * Weight of taking an Agora Card for what it would score the opponent with
	 * their Area. 0 never takes a Card just to deny it.
	 */
	denial: number;
	/** Weight of the expected bonus of Schools started but not yet complete. */
	completeSchool: number;
};

type Difficulty = "easy" | "normal" | "hard";

type RulesConfig = {
	/** Points per Combination. */
	points: {
		/** A Philosopher with their School. */
		school: number;
		/** Added to `school` when the Philosopher founded the School. */
		founderBonus: number;
		/** A Philosopher with one of their Ideas. */
		idea: number;
	};
	completeSchoolBonus: CompleteSchoolBonus;
	/** Cards in each starting Hand. */
	startingHand: number;
	/** The most Cards a Hand may hold at the end of a turn. */
	handLimit: number;
	/** Face-up Cards in the Agora. */
	agoraSize: number;
	secondPlayerCompensation: SecondPlayerCompensation;
	computer: Record<Difficulty, ComputerSettings>;
};

const defaultRules: RulesConfig = {
	points: { school: 2, founderBonus: 1, idea: 3 },
	completeSchoolBonus: { kind: "flat", points: 5 },
	startingHand: 5,
	handLimit: 7,
	agoraSize: 3,
	secondPlayerCompensation: { kind: "none" },
	computer: {
		easy: { noise: 1, denial: 0, completeSchool: 0 },
		normal: { noise: 0.2, denial: 0, completeSchool: 0.5 },
		hard: { noise: 0, denial: 0.5, completeSchool: 1 },
	},
};

/** True when the Philosopher founded the School. */
const isFounder = (
	schoolId: CardId,
	philosopherId: CardId,
	{ getCard }: Pick<Catalog, "getCard">,
): boolean => {
	const school = getCard(schoolId);
	return school?.kind === "school" && school.founder === philosopherId;
};

/** The points a Combination scores under the rules config. */
const combinationPoints = (
	combination: Combination,
	catalog: Pick<Catalog, "getCard">,
	{ points }: Pick<RulesConfig, "points">,
): number => {
	if (combination.kind === "idea") return points.idea;
	const founded = isFounder(
		combination.school,
		combination.philosopher,
		catalog,
	);
	return points.school + (founded ? points.founderBonus : 0);
};

/** The bonus a Complete School with this many Philosophers is worth. */
const completeSchoolPoints = (
	philosophers: number,
	{ completeSchoolBonus }: Pick<RulesConfig, "completeSchoolBonus">,
): number =>
	completeSchoolBonus.kind === "flat"
		? completeSchoolBonus.points
		: completeSchoolBonus.points * philosophers;

export { combinationPoints, completeSchoolPoints, defaultRules, isFounder };
export type {
	CompleteSchoolBonus,
	ComputerSettings,
	Difficulty,
	RulesConfig,
	SecondPlayerCompensation,
};
