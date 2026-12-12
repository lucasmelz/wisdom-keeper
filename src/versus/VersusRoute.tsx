import { useState } from "react";
import { useNavigate } from "react-router";
import { hostNewRoom } from "../app/roomId";
import { useSettings } from "../app/settings";
import { Setup, type VersusSettings, defaultVersusSettings } from "./Setup";
import { VersusTable } from "./VersusTable";

/** A fresh seed for each game, so a reload or a rematch deals anew. */
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;

/** The game on the table: a new round and seed for each start or rematch. */
type Game = { round: number; seed: number };

/**
 * `#/versus`: the setup page, then a game against the Computer. A rematch
 * deals a new game with the same settings; Change settings goes back to the
 * setup page with them. A friend online opens a new Room instead.
 */
export const VersusRoute = () => {
	const language = useSettings((settings) => settings.language);
	const navigate = useNavigate();
	const [settings, setSettings] = useState<VersusSettings>(
		defaultVersusSettings,
	);
	const [game, setGame] = useState<Game | null>(null);
	const deal = () =>
		setGame((last) => ({ round: (last?.round ?? 0) + 1, seed: newSeed() }));

	if (game === null)
		return (
			<Setup
				language={language}
				initial={settings}
				onStart={(chosen) => {
					setSettings(chosen);
					if (chosen.opponent === "friend")
						void navigate(`/room/${hostNewRoom()}`);
					else deal();
				}}
			/>
		);

	return (
		<VersusTable
			key={game.round}
			seed={game.seed}
			difficulty={settings.difficulty}
			fast={settings.fast}
			onRematch={deal}
			onChangeSettings={() => setGame(null)}
		/>
	);
};
