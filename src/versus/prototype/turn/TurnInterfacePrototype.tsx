// PROTOTYPE, throwaway: "Versus turn interface: HUD, setup and end of game" (issue #15).
// Three structurally different turn interfaces around the chosen board (issue #8, variant A),
// switchable via ?variant=A|B|C on /?prototype=versus-turn. Run: npm run prototype:versus-turn
// The pink bar also switches language (EN/PT/ES) and jumps to each screen: setup, Discard 1,
// end of game (normal, tiebreak, full draw). Online play is faked: the "friend" is the same
// greedy stand-in as the Computer.
import { useEffect, useState } from "react";
import { PrototypeSwitcher } from "../../../components/PrototypeSwitcher";
import {
	type Settings,
	type TGame,
	autoplay,
	discard,
	draw,
	forceDiscard,
	fresh,
	greedyStep,
	play,
} from "./flow";
import { type Lang, T } from "./i18n";
import { VariantA } from "./VariantA";
import { VariantB } from "./VariantB";
import { VariantC } from "./VariantC";

const tie = (g: TGame, demo: "tiebreak" | "draw"): TGame => {
	const m = Math.max(...g.scores);
	return { ...g, demo, scores: [m, m] };
};

export type Screen = "setup" | "game";

export type VariantProps = {
	screen: Screen;
	game: TGame;
	lang: Lang;
	settings: Settings;
	setSettings: (s: Settings) => void;
	oppName: string;
	selected: string | null;
	setSelected: (id: string | null) => void;
	draw: (s: "deck" | number) => void;
	play: (id: string | null) => void;
	discard: (id: string) => void;
	start: () => void;
	rematch: () => void;
	toSetup: () => void;
};

const VARIANTS = [
	{ key: "A", name: "Scoreboard bar + history drawer", C: VariantA },
	{ key: "B", name: "Ledger sidebar", C: VariantB },
	{ key: "C", name: "On the table", C: VariantC },
];

export function TurnInterfacePrototype() {
	const q = new URLSearchParams(location.search);
	const [variant, setVariant] = useState(q.get("variant") ?? "A");
	const [lang, setLang] = useState<Lang>((q.get("lang") as Lang) ?? "en");
	const [screen, setScreen] = useState<Screen>("setup");
	const [settings, setSettings] = useState<Settings>({
		opponent: "computer",
		difficulty: "normal",
		fast: false,
	});
	const [game, setGame] = useState<TGame>(fresh);
	const [selected, setSelected] = useState<string | null>(null);

	// The opponent's turn, shown at human pace unless "fast opponent" is on (issue #7).
	useEffect(() => {
		if (screen !== "game" || game.over || game.turn !== 1) return;
		const slow = settings.opponent === "online" ? 1600 : 900;
		const t = setTimeout(() => setGame(greedyStep), settings.fast ? 120 : slow);
		return () => clearTimeout(t);
	}, [game, screen, settings]);

	const param = (k: string, v: string) => {
		const p = new URLSearchParams(location.search);
		p.set(k, v);
		history.replaceState(null, "", `?${p}`);
	};
	const mine = (f: (g: TGame) => TGame) =>
		setGame((g) => (g.turn === 0 && !g.over ? f(g) : g));

	const props: VariantProps = {
		screen,
		game,
		lang,
		settings,
		setSettings,
		oppName: settings.opponent === "online" ? T[lang].opponent : T[lang].computer,
		selected,
		setSelected,
		draw: (s) => mine((g) => draw(g, s)),
		play: (id) => mine((g) => play(g, id)),
		discard: (id) => mine((g) => discard(g, id)),
		start: () => {
			setGame(fresh());
			setScreen("game");
		},
		rematch: () => {
			setGame(fresh());
			setScreen("game");
		},
		toSetup: () => setScreen("setup"),
	};

	const V = (VARIANTS.find((v) => v.key === variant) ?? VARIANTS[0]).C;
	const dbg = "rounded-full bg-white/20 px-2 py-1 hover:bg-white/30";
	return (
		<div className="h-screen w-screen overflow-hidden bg-stone-900 text-stone-100">
			<V {...props} />
			<PrototypeSwitcher
				variants={VARIANTS}
				current={variant}
				onChange={(k) => {
					param("variant", k);
					setVariant(k);
				}}
				extra={
					<span className="ml-2 flex items-center gap-1">
						{(["en", "pt", "es"] as const).map((l) => (
							<button
								key={l}
								type="button"
								className={`${dbg} ${l === lang ? "bg-white text-fuchsia-700" : ""}`}
								onClick={() => {
									param("lang", l);
									setLang(l);
								}}
							>
								{l.toUpperCase()}
							</button>
						))}
						<span className="mx-1 opacity-50">|</span>
						<button type="button" className={dbg} onClick={() => setScreen("setup")}>
							setup
						</button>
						<button
							type="button"
							className={dbg}
							onClick={() => {
								setScreen("game");
								setGame((g) => forceDiscard(g.over ? fresh() : g));
							}}
						>
							discard
						</button>
						<button
							type="button"
							className={dbg}
							onClick={() => {
								setScreen("game");
								setGame((g) => autoplay(g));
							}}
						>
							end
						</button>
						<button
							type="button"
							className={dbg}
							onClick={() => {
								setScreen("game");
								setGame((g) => tie(autoplay(g), "tiebreak"));
							}}
						>
							tiebreak
						</button>
						<button
							type="button"
							className={dbg}
							onClick={() => {
								setScreen("game");
								setGame((g) => tie(autoplay(g), "draw"));
							}}
						>
							draw
						</button>
					</span>
				}
			/>
		</div>
	);
}
