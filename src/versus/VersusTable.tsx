import { useState } from "react";
import type { Difficulty } from "../engine";
import { GameTable } from "./GameTable";
import { createComputerGame, fastTiming, humanTiming } from "./computerGame";

type VersusTableProps = {
	seed: number;
	difficulty: Difficulty;
	/** A Fast opponent: the Computer plays without its human-paced pauses. */
	fast: boolean;
	/** A new game with the same settings. */
	onRematch: () => void;
	/** Back to the setup page. */
	onChangeSettings: () => void;
};

/** One game against the Computer, dealt from this seed. */
const VersusTable = ({
	seed,
	difficulty,
	fast,
	onRematch,
	onChangeSettings,
}: VersusTableProps) => {
	const [store] = useState(() =>
		createComputerGame({
			seed,
			difficulty,
			timing: fast ? fastTiming : humanTiming,
		}),
	);
	return (
		<GameTable
			store={store}
			against={{ kind: "computer", difficulty }}
			onRematch={onRematch}
			onChangeSettings={onChangeSettings}
		/>
	);
};

export { VersusTable };
