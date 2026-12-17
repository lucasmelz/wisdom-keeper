import { useEffect, useState } from "react";
import { Outlet, useMatches, useOutletContext } from "react-router";
import { htmlLang, useSettings } from "./settings";
import { useMusic } from "./useMusic";

// The layout route around every screen. It holds the menu music and
// background; a route turns either off (null) or replaces it with its
// `handle`, and the deepest route that sets one wins.

type ShellHandle = {
	music?: string | null;
	background?: string | null;
};

const menuMusic = "assets/sounds/openingsong.mp3";
const menuBackground = "assets/initial-screen.jpeg";

const useShellMedia = () => {
	let music: string | null = menuMusic;
	let background: string | null = menuBackground;
	for (const { handle } of useMatches()) {
		const shell = handle as ShellHandle | undefined;
		if (shell?.music !== undefined) music = shell.music;
		if (shell?.background !== undefined) background = shell.background;
	}
	return { music, background };
};

/** What the layout shares with the screens inside it. */
type ShellContext = {
	/** True once the player has clicked through the start splash. */
	started: boolean;
	start: () => void;
};

const useShell = () => useOutletContext<ShellContext>();

const AppLayout = () => {
	const language = useSettings((settings) => settings.language);
	const musicOn = useSettings((settings) => settings.music);
	const { music, background } = useShellMedia();
	const [started, setStarted] = useState(false);

	useEffect(() => {
		document.documentElement.lang = htmlLang[language];
	}, [language]);

	useMusic(musicOn ? music : null);

	return (
		<main
			className="w-screen h-screen"
			style={
				background
					? {
							backgroundImage: `url("${background}")`,
							backgroundSize: "cover",
							backgroundPosition: "center",
						}
					: undefined
			}
		>
			<Outlet
				context={
					{ started, start: () => setStarted(true) } satisfies ShellContext
				}
			/>
		</main>
	);
};

export { AppLayout, useShell };
export type { ShellHandle };
