import type { CardId } from "../cards";

// Each School's accent in the Gallery's chrome (chapter bars, chip dots),
// taken from its Card theme. Always shown with the School's name, never alone.
const schoolColours: Record<CardId, string> = {
	"ionian-school": "#2f6a22",
	"pythagorean-school": "#a8772a",
	"heraclitean-school": "#7a1616",
	"eleatic-school": "#cfcac2",
	"pluralist-school": "#2a3d8f",
	"socratic-school": "#2b4c7e",
	"platonic-school": "#a33a2c",
	"peripatetic-school": "#b9c4a6",
};

/** A School's accent colour, grey for an unknown School. */
export const schoolColour = (school: CardId | undefined): string =>
	(school && schoolColours[school]) || "#888888";
