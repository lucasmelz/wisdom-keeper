// PROTOTYPE, throwaway: "Versus board and 3D scene" (issue #8).
// Three structurally different Versus tables, switchable via ?variant=A|B|C on the
// throwaway page /?prototype=versus-board. Run: npm run prototype:versus-board
import { useEffect, useState } from "react";
import { PrototypeSwitcher } from "../../components/PrototypeSwitcher";
import { VariantA } from "./VariantA";
import { VariantB } from "./VariantB";
import { VariantC } from "./VariantC";
import {
	type Game,
	computerDraw,
	computerPlay,
	draw,
	newGame,
	play,
} from "./engine";

export type GameProps = {
	game: Game;
	draw: (source: "deck" | number) => void;
	play: (id: string | null) => void;
};

const VARIANTS = [
	{ key: "A", name: "Across the table", C: VariantA },
	{ key: "B", name: "Top-down ledger", C: VariantB },
	{ key: "C", name: "Theatre camera, drag to play", C: VariantC },
];

function useProtoGame() {
	const [game, setGame] = useState<Game>(newGame);
	useEffect(() => {
		if (game.over || game.turn !== 1) return;
		const t = setTimeout(
			() =>
				setGame((g) =>
					g.phase === "draw"
						? draw(g, computerDraw(g))
						: play(g, computerPlay(g)),
				),
			game.phase === "draw" ? 900 : 1100,
		);
		return () => clearTimeout(t);
	}, [game]);
	const mine = game.turn === 0 && !game.over;
	return {
		game,
		draw: (s: "deck" | number) => mine && setGame((g) => draw(g, s)),
		play: (id: string | null) => mine && setGame((g) => play(g, id)),
		reset: () => setGame(newGame()),
	};
}

export function VersusBoardPrototype() {
	const [variant, setVariant] = useState(
		() => new URLSearchParams(location.search).get("variant") ?? "A",
	);
	const { game, draw, play, reset } = useProtoGame();
	const change = (k: string) => {
		const p = new URLSearchParams(location.search);
		p.set("variant", k);
		history.replaceState(null, "", `?${p}`);
		setVariant(k);
	};
	const V = (VARIANTS.find((v) => v.key === variant) ?? VARIANTS[0]).C;
	return (
		<div className="w-screen h-screen overflow-hidden bg-stone-900 text-stone-100">
			<V game={game} draw={draw} play={play} />
			<PrototypeSwitcher
				variants={VARIANTS}
				current={variant}
				onChange={change}
				extra={
					<button
						type="button"
						className="ml-2 rounded-full bg-white/20 px-2 py-1"
						onClick={reset}
					>
						new game
					</button>
				}
			/>
		</div>
	);
}
