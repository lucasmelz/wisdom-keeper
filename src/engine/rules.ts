import type { CardId, Catalog, Combination } from "../cards";

// The rules config: the tunable numbers of Versus mode in one place, so
// balancing needs no code changes. Rules themselves follow issue #2. For now
// it holds the Combination points; the Versus engine (#31) adds the rest.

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
};

const defaultRules: RulesConfig = {
	points: { school: 2, founderBonus: 1, idea: 3 },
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
	{ points }: RulesConfig,
): number => {
	if (combination.kind === "idea") return points.idea;
	const founded = isFounder(
		combination.school,
		combination.philosopher,
		catalog,
	);
	return points.school + (founded ? points.founderBonus : 0);
};

export { combinationPoints, defaultRules, isFounder };
export type { RulesConfig };
