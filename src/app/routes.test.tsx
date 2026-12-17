import { act, fireEvent, render, screen } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { offlineRoomNetwork } from "../online/fakeRoomNetwork";
import { axe } from "../test/axe";
import { appRoutes } from "./routes";
import { defaultSettings, useSettings } from "./settings";

// Historic mode draws a WebGL scene, so a stand-in takes its place here.
const historic = async () => ({
	Component: () => <h1>Historic stand-in</h1>,
});

const renderApp = (
	path: string,
	{ showUnfinishedModes = true }: { showUnfinishedModes?: boolean } = {},
) => {
	const router = createMemoryRouter(
		appRoutes({
			showUnfinishedModes,
			historic,
			roomNetwork: offlineRoomNetwork,
		}),
		{
			initialEntries: [path],
		},
	);
	const view = render(<RouterProvider router={router} />);
	return { router, ...view };
};

const clickThroughSplash = async () => {
	fireEvent.click(
		await screen.findByRole("button", { name: "Click to Start" }),
	);
};

beforeEach(() => {
	localStorage.clear();
	useSettings.setState(defaultSettings);
});

describe("start menu", () => {
	it("opens on a splash, then shows every mode", async () => {
		renderApp("/");

		await clickThroughSplash();

		expect(
			screen.getByRole("heading", { name: "Wisdom Keeper" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Historic Mode" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Versus the Computer" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Play Online" }),
		).toBeInTheDocument();
		expect(screen.getByRole("link", { name: "Gallery" })).toBeInTheDocument();
	});

	it("leaves hidden modes off the menu while the visibility flag is off", async () => {
		renderApp("/", { showUnfinishedModes: false });

		await clickThroughSplash();

		expect(screen.getByRole("link", { name: "Start Game" })).toHaveAttribute(
			"href",
			"/historic",
		);
		expect(screen.queryByText("Versus the Computer")).not.toBeInTheDocument();
		expect(screen.queryByText("Play Online")).not.toBeInTheDocument();
		expect(screen.queryByText("Gallery")).not.toBeInTheDocument();
	});

	it("still opens hidden Versus mode by URL", async () => {
		const { router } = renderApp("/versus", { showUnfinishedModes: false });

		expect(
			await screen.findByRole(
				"heading",
				{ name: "Who will you play?" },
				// The first visit loads the lazy chunk, three.js included.
				{ timeout: 10_000 },
			),
		).toBeInTheDocument();
		expect(router.state.location.pathname).toBe("/versus");
	});

	it("still opens a hidden Room by URL", async () => {
		const path = "/room/wisdomkeeper-abc123";
		const { router } = renderApp(path, { showUnfinishedModes: false });

		expect(
			await screen.findByRole("dialog", {
				name: "Connecting to the game server…",
			}),
		).toBeInTheDocument();
		expect(router.state.location.pathname).toBe(path);
	});

	it("still opens the hidden Gallery by URL", async () => {
		const { router } = renderApp("/gallery/plato", {
			showUnfinishedModes: false,
		});

		expect(
			await screen.findByRole("dialog", { name: "Plato" }),
		).toBeInTheDocument();
		expect(router.state.location.pathname).toBe("/gallery/plato");
	});

	it("has no serious accessibility violations", async () => {
		const { container } = renderApp("/");
		expect(await axe(container)).toHaveNoViolations();

		await clickThroughSplash();
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("routes", () => {
	it("resolves /historic", async () => {
		renderApp("/");
		await clickThroughSplash();

		fireEvent.click(screen.getByRole("link", { name: "Historic Mode" }));

		expect(
			await screen.findByRole("heading", { name: "Historic stand-in" }),
		).toBeInTheDocument();
	});

	it("resolves /versus to the Versus setup page", async () => {
		renderApp("/versus");

		expect(
			await screen.findByRole(
				"heading",
				{ name: "Who will you play?" },
				// The first visit loads the lazy chunk, three.js included.
				{ timeout: 10_000 },
			),
		).toBeInTheDocument();
		expect(
			screen.getByRole("radio", { name: /The Computer/ }),
		).toBeInTheDocument();
	});

	it("resolves /room/:id", async () => {
		renderApp("/room/wisdomkeeper-abc123");

		expect(
			await screen.findByRole("heading", { name: "Online Room" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("dialog", { name: "Connecting to the game server…" }),
		).toBeInTheDocument();
	});

	it.each([
		["/gallery", /Gallery/],
		["/gallery/plato", /Gallery/],
	])("resolves %s", async (path, heading) => {
		renderApp(path);

		expect(
			await screen.findByRole("heading", { name: heading, hidden: true }),
		).toBeInTheDocument();
	});

	it("leads from a Room back to the main menu", async () => {
		const { router, container } = renderApp("/room/wisdomkeeper-abc123");

		fireEvent.click(await screen.findByRole("link", { name: "Main menu" }));

		expect(router.state.location.pathname).toBe("/");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("moves between screens with Back and Forward", async () => {
		const { router } = renderApp("/");
		await clickThroughSplash();

		fireEvent.click(screen.getByRole("link", { name: "Gallery" }));
		expect(
			await screen.findByRole("heading", { name: /Gallery/ }),
		).toBeInTheDocument();

		await act(() => router.navigate(-1));
		expect(
			screen.getByRole("heading", { name: "Wisdom Keeper" }),
		).toBeInTheDocument();

		await act(() => router.navigate(1));
		expect(
			await screen.findByRole("heading", { name: /Gallery/ }),
		).toBeInTheDocument();
	});

	it("opens a new Room from Play Online", async () => {
		const { router } = renderApp("/");
		await clickThroughSplash();

		fireEvent.click(screen.getByRole("button", { name: "Play Online" }));

		expect(
			await screen.findByRole("heading", { name: "Online Room" }),
		).toBeInTheDocument();
		expect(router.state.location.pathname).toMatch(
			/^\/room\/wisdomkeeper-[0-9a-f]{16}$/,
		);
	});

	it("sends an unknown URL back to the start menu", async () => {
		const { router } = renderApp("/no-such-screen");

		await clickThroughSplash();

		expect(router.state.location.pathname).toBe("/");
		expect(
			screen.getByRole("heading", { name: "Wisdom Keeper" }),
		).toBeInTheDocument();
	});
});

describe("settings", () => {
	const reloadApp = async (path = "/") => {
		vi.resetModules();
		const { appRoutes: reloadedRoutes } = await import("./routes");
		const router = createMemoryRouter(
			reloadedRoutes({
				showUnfinishedModes: true,
				historic,
				roomNetwork: offlineRoomNetwork,
			}),
			{ initialEntries: [path] },
		);
		return render(<RouterProvider router={router} />);
	};

	it.each([
		["Portuguese", "Portuguese", "Grécia Antiga", "Modo Histórico", "pt"],
		["Spanish", "Spanish", "Grecia Antigua", "Modo Histórico", "es"],
	])(
		"switches the menu and <html lang> to %s",
		async (_language, languageName, subtitle, historic, lang) => {
			renderApp("/");
			await clickThroughSplash();

			fireEvent.click(screen.getByRole("button", { name: "Change Language" }));
			fireEvent.click(screen.getByRole("button", { name: languageName }));

			expect(screen.getByText(subtitle)).toBeInTheDocument();
			expect(screen.getByRole("link", { name: historic })).toBeInTheDocument();
			expect(document.documentElement.lang).toBe(lang);
		},
	);

	it.each([
		[
			"Portuguese",
			"Sala Online",
			"Conectando ao servidor do jogo…",
			"Menu principal",
		],
		[
			"Spanish",
			"Sala en Línea",
			"Conectando con el servidor del juego…",
			"Menú principal",
		],
	] as const)(
		"shows a Room in %s",
		async (language, heading, connecting, mainMenu) => {
			useSettings.setState({ language });
			renderApp("/room/wisdomkeeper-abc123");

			expect(
				await screen.findByRole("heading", { name: heading }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("dialog", { name: connecting }),
			).toBeInTheDocument();
			expect(screen.getByRole("link", { name: mainMenu })).toBeInTheDocument();
		},
	);

	it("switches <html lang> from the Settings menu of the Versus setup", async () => {
		renderApp("/versus");

		fireEvent.click(await screen.findByRole("button", { name: "Settings" }));
		fireEvent.change(screen.getByRole("combobox", { name: "Language" }), {
			target: { value: "Spanish" },
		});

		expect(document.documentElement.lang).toBe("es");
		expect(screen.getByRole("button", { name: "Ajustes" })).toBeInTheDocument();
	});

	it("starts in English with music and sounds on", async () => {
		renderApp("/");
		await clickThroughSplash();

		fireEvent.click(screen.getByRole("button", { name: "Settings" }));

		expect(document.documentElement.lang).toBe("en");
		expect(screen.getByRole("switch", { name: "Music" })).toBeChecked();
		expect(screen.getByRole("switch", { name: "Sounds" })).toBeChecked();
		expect(
			screen.getByRole("switch", { name: "Reduce Motion" }),
		).not.toBeChecked();
	});

	it("remembers language, music, sounds and Reduce Motion across a reload", async () => {
		const first = renderApp("/");
		await clickThroughSplash();
		fireEvent.click(screen.getByRole("button", { name: "Change Language" }));
		fireEvent.click(screen.getByRole("button", { name: "Portuguese" }));
		fireEvent.click(screen.getByRole("button", { name: "Configurações" }));
		fireEvent.click(screen.getByRole("switch", { name: "Música" }));
		fireEvent.click(screen.getByRole("switch", { name: "Sons" }));
		fireEvent.click(screen.getByRole("switch", { name: "Reduzir Movimento" }));
		first.unmount();

		const { container } = await reloadApp();
		fireEvent.click(
			await screen.findByRole("button", { name: "Clique para Começar" }),
		);
		fireEvent.click(screen.getByRole("button", { name: "Configurações" }));

		expect(screen.getByRole("switch", { name: "Música" })).not.toBeChecked();
		expect(screen.getByRole("switch", { name: "Sons" })).not.toBeChecked();
		expect(
			screen.getByRole("switch", { name: "Reduzir Movimento" }),
		).toBeChecked();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("falls back to the defaults when the saved settings are unreadable", async () => {
		localStorage.setItem("wisdom-keeper-settings", "{not json");

		await reloadApp();

		expect(
			await screen.findByRole("button", { name: "Click to Start" }),
		).toBeInTheDocument();
	});

	it("lets the OS decide Reduce Motion where an older save stored it off", async () => {
		localStorage.setItem(
			"wisdom-keeper-settings",
			JSON.stringify({
				state: { language: "English", music: true, reduceMotion: false },
				version: 1,
			}),
		);

		await reloadApp();
		const { useSettings: reloadedSettings } = await import("./settings");

		expect(reloadedSettings.getState()).toMatchObject({
			language: "English",
			music: true,
			reduceMotion: null,
		});
	});

	it("keeps the valid saved settings and drops the rest", async () => {
		localStorage.setItem(
			"wisdom-keeper-settings",
			JSON.stringify({
				state: { language: "Klingon", music: false, soundEffects: "yes" },
				version: 1,
			}),
		);

		await reloadApp();
		fireEvent.click(
			await screen.findByRole("button", { name: "Click to Start" }),
		);
		fireEvent.click(screen.getByRole("button", { name: "Settings" }));

		expect(screen.getByRole("switch", { name: "Music" })).not.toBeChecked();
		expect(screen.getByRole("switch", { name: "Sounds" })).toBeChecked();
	});
});
