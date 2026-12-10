import { type CardId, cards, membersOf } from "../cards";
import { type RulesConfig, completeSchoolPoints } from "./rules";
import type {
	CompleteSchool,
	GameResult,
	Seat,
	SideResult,
	SideState,
} from "./types";

// Final scoring: Combination points, Complete School bonuses and the
// second-player compensation, then the winner with its tiebreak.

/** The total of a list of scored things. */
const sumPoints = (scored: readonly { points: number }[]): number =>
	scored.reduce((sum, { points }) => sum + points, 0);

const schools = cards.filter((card) => card.kind === "school");

/** Each School played in the Area together with all of its Philosophers. */
const completeSchoolsIn = (
	area: CardId[],
	rules: RulesConfig,
): CompleteSchool[] =>
	schools.flatMap((school) => {
		const members = membersOf(school.id);
		const complete =
			area.includes(school.id) && members.every((id) => area.includes(id));
		return complete
			? [
					{
						school: school.id,
						points: completeSchoolPoints(members.length, rules),
					},
				]
			: [];
	});

/** Points the side going second gets from the compensation menu. */
const compensationFor = (
	seat: Seat,
	firstSeat: Seat,
	{ secondPlayerCompensation }: RulesConfig,
): number =>
	seat !== firstSeat && secondPlayerCompensation.kind === "extraPoints"
		? secondPlayerCompensation.points
		: 0;

const sideResult = (
	side: SideState,
	compensationPoints: number,
	rules: RulesConfig,
): SideResult => {
	const combinationPoints = sumPoints(side.combinations);
	const completeSchools = completeSchoolsIn(side.area, rules);
	const bonus = sumPoints(completeSchools);
	return {
		combinations: side.combinations,
		combinationPoints,
		completeSchools,
		compensationPoints,
		total: combinationPoints + bonus + compensationPoints,
	};
};

/**
 * The final result. Cards left in a Hand score nothing. The highest total
 * wins; a tie goes to whoever made more Combinations, and is otherwise a
 * draw.
 */
const gameResult = (
	sides: [SideState, SideState],
	firstSeat: Seat,
	rules: RulesConfig,
): GameResult => {
	const results: [SideResult, SideResult] = [
		sideResult(sides[0], compensationFor(0, firstSeat, rules), rules),
		sideResult(sides[1], compensationFor(1, firstSeat, rules), rules),
	];
	const [first, second] = results;
	if (first.total !== second.total)
		return {
			sides: results,
			winner: first.total > second.total ? 0 : 1,
			decidedBy: "score",
		};
	const firstMade = first.combinations.length;
	const secondMade = second.combinations.length;
	if (firstMade !== secondMade)
		return {
			sides: results,
			winner: firstMade > secondMade ? 0 : 1,
			decidedBy: "combinations",
		};
	return { sides: results, winner: null, decidedBy: "draw" };
};

export { gameResult, sumPoints };
