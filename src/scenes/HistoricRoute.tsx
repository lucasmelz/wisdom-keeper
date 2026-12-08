import { useLayoutEffect, useState } from "react";
import { LeaveGameGuard } from "../app/LeaveGameGuard";
import { useSettings } from "../app/settings";
import { useGameState } from "../hooks/useGameState";
import { GameScene } from "./GameScene";

/**
 * `#/historic`: a new Historic mode game each time the player enters, in the
 * language they chose. Leaving asks first while the game is in progress.
 */
export const HistoricRoute = () => {
	const resetGameState = useGameState((state) => state.resetGameState);
	const [isReset, setIsReset] = useState(false);
	const inProgress = useGameState(
		(state) =>
			!state.isGameLoading &&
			!state.gameOver &&
			state.placedCards.length < state.deck.length,
	);

	// Reset before the scene's first paint, so a finished game never flashes.
	useLayoutEffect(() => {
		resetGameState(useSettings.getState().language);
		setIsReset(true);
	}, [resetGameState]);

	if (!isReset) return null;
	return (
		<>
			<GameScene />
			<LeaveGameGuard when={inProgress} />
		</>
	);
};
