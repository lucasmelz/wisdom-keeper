import type { CardId } from "../../cards";

// The year (BC) by which each Philosopher must be on the board.
const chronology: Record<number, CardId[]> = {
	335: ["strato"],
	371: ["theophrastus"],
	384: ["aristotle"],
	396: ["xenocrates"],
	410: ["speusippus"],
	428: ["plato"],
	440: ["cratylus"],
	460: ["democritus"],
	469: ["socrates"],
	470: ["leucippus", "philolaus"],
	490: ["melissus"],
	500: ["zeno", "anaxagoras"],
	515: ["parmenides"],
	544: ["heraclitus"],
	570: ["pythagoras"],
	585: ["anaximenes"],
	610: ["anaximander"],
	624: ["thales"],
};

export { chronology };
