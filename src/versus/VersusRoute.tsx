import { useState } from "react";
import { VersusTable } from "./VersusTable";

/** A fresh seed for each game, so a reload or a rematch deals anew. */
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;

/**
 * `#/versus`: a game against the Computer on Normal. Each visit, and each
 * Play again, starts a new game.
 */
export const VersusRoute = () => {
	const [game, setGame] = useState(() => ({ round: 0, seed: newSeed() }));
	return (
		<VersusTable
			key={game.round}
			seed={game.seed}
			difficulty="normal"
			onPlayAgain={() =>
				setGame(({ round }) => ({ round: round + 1, seed: newSeed() }))
			}
		/>
	);
};
