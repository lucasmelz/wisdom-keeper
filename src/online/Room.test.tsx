import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hostNewRoom, hostsRoom } from "../app/roomId";
import { appRoutes } from "../app/routes";
import { defaultSettings, useSettings } from "../app/settings";
import type { Language } from "../cards";
import {
	type Seat,
	chooseComputerMove,
	computerRng,
	createGame,
	defaultRules,
} from "../engine";
import { axe } from "../test/axe";
import { browserClock } from "./browserClock";
import {
	type FakeRoomNetwork,
	createFakeRoomNetwork,
	offlineRoomNetwork,
} from "./fakeRoomNetwork";
import { roomTimeouts } from "./peer/config";
import { createRoom } from "./room";
import { createGuestSession } from "./session/guestSession";
import { type HostSession, createHostSession } from "./session/hostSession";
import { memoryKeep } from "./testRoom";

// A Room's page through the app's routes, over an in-memory network. The
// page is one browser; the other side of the Room is a bare session on the
// same network. Nothing crosses until `deliver()`.

const historic = async () => ({ Component: () => <h1>Historic</h1> });

const roomPath = "/room/wisdomkeeper-0123456789abcdef";

/** The first seed whose game starts with this side: 0 is the Host. */
const seedWhereFirst = (seat: Seat) => {
	for (let seed = 1; ; seed++) {
		if (createGame(seed, defaultRules).firstSeat === seat) return seed;
	}
};

/** Opens a Room's page at `path` as one browser on `network`. */
const renderRoom = (
	path: string,
	network: FakeRoomNetwork | null = createFakeRoomNetwork(),
) => {
	const router = createMemoryRouter(
		appRoutes({
			showUnfinishedModes: true,
			historic,
			roomNetwork: network ? async () => network.browser() : offlineRoomNetwork,
		}),
		{ initialEntries: ["/", path], initialIndex: 1 },
	);
	const view = render(<RouterProvider router={router} />);
	return { router, network, ...view };
};

/** Delivers every message, inside React's act. */
const deliver = (network: FakeRoomNetwork) => act(() => network.deliver());

/** Lets timers run, such as the glow on a Card the Host takes. */
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/** The page of the Room this browser opened, waiting with its link. */
const renderHostPage = async (language: Language = "English") => {
	useSettings.setState({ language });
	const id = hostNewRoom();
	const page = renderRoom(`/room/${id}`);
	await screen.findByRole(
		"button",
		{ name: /^(Copy link|Copiar link|Copiar enlace)$/ },
		// The first visit loads the lazy chunk, three.js included.
		{ timeout: 10_000 },
	);
	return { ...page, id };
};

/** What the bare sessions run on: the timers the tests fake. */
const shared = { clock: browserClock, timeouts: roomTimeouts };

/** A bare Guest that opens the Room's link in a browser of its own. */
const openGuest = (
	network: FakeRoomNetwork,
	options: {
		version?: number;
		keep?: ReturnType<typeof memoryKeep<string>>;
	} = {},
) =>
	createGuestSession({
		...shared,
		transport: network.channel.visitor(),
		keep: memoryKeep(),
		...options,
	});

/** A Host waiting in the Room for the page to join it as its Guest. */
const openHost = (
	network: FakeRoomNetwork,
	options: { seed?: number; version?: number } = {},
): HostSession =>
	createHostSession({
		...shared,
		transport: network.channel.host,
		keep: memoryKeep(),
		createSeed: () => options.seed ?? seedWhereFirst(0),
		version: options.version,
	});

/** The page of a Room opened elsewhere, once it has dialled the Host. */
const renderGuestPage = async (
	options: { seed?: number; version?: number } = {},
) => {
	const network = createFakeRoomNetwork();
	const host = openHost(network, options);
	const page = renderRoom(roomPath, network);
	await screen.findByRole(
		"dialog",
		{ name: /^(Joining the Room…|Entrando na Sala…|Entrando en la Sala…)$/ },
		{ timeout: 10_000 },
	);
	return { ...page, network, host };
};

/** Waits for the table of a game that has started. */
const table = () =>
	screen.findByRole("group", { name: "You" }, { timeout: 10_000 });

const press = (key: string) =>
	fireEvent.keyDown(document.activeElement ?? document.body, { key });

const instruction = () => screen.getByTestId("instruction").textContent;

/** Opens the Settings panel at the top right. */
const openSettings = () => {
	fireEvent.click(screen.getByRole("button", { name: "Settings" }));
	return screen.getByRole("group", { name: "Settings" });
};

/** Settings, then Initial menu: the way out of a game. */
const leaveFromSettings = () =>
	fireEvent.click(
		within(openSettings()).getByRole("link", { name: "Initial menu" }),
	);

const currentStep = () =>
	screen
		.queryByRole("list", { name: "Your turn" })
		?.querySelector('[aria-current="step"]')?.textContent ?? null;

const result = () =>
	screen.queryByRole("heading", { name: /^(You win!|You lose|Draw)$/ });

/** Plays the Guest's page and the Host to the end of the game: the ledger. */
const playToTheLedger = async (network: FakeRoomNetwork, host: HostSession) => {
	await deliver(network);
	await table();
	await wait(1);
	let rng = computerRng(1, 0);

	for (let move = 0; move < 400 && !result(); move++) {
		const view = host.view ?? fail();
		if (view.toAct === 0 && view.step !== "over") {
			// The Host plays as the Computer would.
			const choice = chooseComputerMove(view, "normal", rng);
			rng = choice.rng;
			const { seat: _, ...intent } = choice.move;
			host.move(intent as Parameters<HostSession["move"]>[0]);
			await deliver(network);
			// A Card the Host takes from the Agora glows first.
			await wait(500);
		} else if (screen.queryByRole("dialog", { name: "Discard 1 Card" })) {
			press("1");
			press("Enter");
			await deliver(network);
		} else if (currentStep() === "Draw") {
			// The Deck while it lasts, then the Agora.
			for (const key of ["d", "1", "2", "3"]) {
				press(key);
				await deliver(network);
				if (currentStep() !== "Draw") break;
			}
		} else {
			press("1");
			press("Enter");
			await deliver(network);
		}
	}
};

beforeEach(() => {
	localStorage.clear();
	useSettings.setState(defaultSettings);
	vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe("the Host's page", () => {
	it("waits for a friend with the Room's link, Copy link focused", async () => {
		const writeText = vi.fn(async () => {});
		Object.defineProperty(navigator, "clipboard", {
			value: { writeText },
			configurable: true,
		});
		const { container, id } = await renderHostPage();

		expect(
			screen.getByRole("heading", { name: "Invite your friend" }),
		).toBeInTheDocument();
		const link = within(screen.getByRole("region", { name: "Room link" }));
		expect(link.getByText(new RegExp(`/room/${id}$`))).toBeInTheDocument();
		expect(
			screen.getByText("Waiting for your friend to open the link…"),
		).toBeInTheDocument();
		const copy = screen.getByRole("button", { name: "Copy link" });
		await waitFor(() => expect(copy).toHaveFocus());
		expect(await axe(container)).toHaveNoViolations();

		await act(async () => fireEvent.click(copy));

		expect(writeText).toHaveBeenCalledWith(
			expect.stringMatching(new RegExp(`/room/${id}$`)),
		);
		expect(screen.getByRole("status")).toHaveTextContent("Link copied");
	});

	it("starts the game by itself once the friend opens the link", async () => {
		const { network } = await renderHostPage();

		openGuest(network ?? fail());
		await wait(0);
		await deliver(network ?? fail());

		await table();
		const opponent = screen.getByRole("group", { name: "Opponent" });
		expect(opponent).toHaveTextContent("Online Room");
		expect(
			screen.getByRole("heading", { name: "Versus an opponent online" }),
		).toBeInTheDocument();
	});

	it("closes the Room for the start menu, and forgets it", async () => {
		const { router, id } = await renderHostPage();

		fireEvent.click(screen.getByRole("button", { name: "Close the Room" }));

		await waitFor(() => expect(router.state.location.pathname).toBe("/"));
		expect(hostsRoom(id)).toBe(false);
	});

	it("leaves for the start menu from Settings without asking, before the Guest joins", async () => {
		const { router } = await renderHostPage();

		leaveFromSettings();

		await waitFor(() => expect(router.state.location.pathname).toBe("/"));
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it.each([
		["Portuguese", "Convide alguém", "Copiar link", "Fechar a Sala"],
		["Spanish", "Invita a alguien", "Copiar enlace", "Cerrar la Sala"],
	] as const)(
		"invites a friend in %s",
		async (language, title, copy, close) => {
			const { container } = await renderHostPage(language);

			expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
			await waitFor(() =>
				expect(screen.getByRole("button", { name: copy })).toHaveFocus(),
			);
			expect(screen.getByRole("button", { name: close })).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();
		},
	);
});

describe("the Guest's page", () => {
	it("joins by opening the link, and the game starts", async () => {
		const { network, host } = await renderGuestPage();

		await deliver(network);

		await table();
		expect(host.status).toBe("playing");
		expect(screen.getByRole("group", { name: "Opponent" })).toHaveTextContent(
			"Online Room",
		);
	});

	it("shows its move as pending until the Host confirms it", async () => {
		const { network } = await renderGuestPage({ seed: seedWhereFirst(1) });
		await deliver(network);
		await table();
		await wait(1);
		expect(currentStep()).toBe("Draw");

		press("d");

		expect(instruction()).toBe("Sending your move…");
		// Still the Draw step: nothing shows until the Host confirms it.
		expect(currentStep()).toBe("Draw");

		await deliver(network);

		expect(currentStep()).toBe("Play");
		expect(instruction()).toMatch(/^Play a Card/);
	});

	it("locks the table and dims your side on the Host's turn", async () => {
		const { network } = await renderGuestPage({ seed: seedWhereFirst(0) });
		await deliver(network);
		await table();
		await wait(1);

		expect(instruction()).toBe(
			"Your opponent is taking their turn. The table is locked.",
		);
		expect(within(screen.getByRole("banner")).getByText("Opponent’s turn"));
		press("d");
		expect(instruction()).toBe(
			"Your opponent is taking their turn. The table is locked.",
		);
	});

	it("asks before leaving a game in progress, and tells the Host on Leave game", async () => {
		const { network, host, router } = await renderGuestPage();
		await deliver(network);
		await table();

		leaveFromSettings();

		const prompt = await screen.findByRole("alertdialog", {
			name: "Leave this game?",
		});
		expect(prompt).toHaveAccessibleDescription(
			"Your opponent will be told that you left, and the game will end.",
		);
		fireEvent.click(within(prompt).getByRole("button", { name: "Leave game" }));
		await waitFor(() => expect(router.state.location.pathname).toBe("/"));
		await deliver(network);

		expect(host.endReason).toBe("opponentEnded");
	});

	it("stays in the game on Keep playing", async () => {
		const { network, host, router } = await renderGuestPage();
		await deliver(network);
		await table();

		leaveFromSettings();
		fireEvent.click(
			within(await screen.findByRole("alertdialog")).getByRole("button", {
				name: "Keep playing",
			}),
		);
		await deliver(network);

		expect(router.state.location.pathname).toMatch(/^\/room\//);
		expect(screen.getByRole("button", { name: "Settings" })).toHaveFocus();
		expect(host.endReason).toBeNull();
	});

	it("plays a whole game with the Host, to the ledger", async () => {
		const { network, host } = await renderGuestPage();
		await playToTheLedger(network, host);

		expect(result()).toBeInTheDocument();
		expect(
			screen.getByRole("region", { name: "Opponent · Online Room" }),
		).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Rematch" })).toHaveFocus();
	});
});

describe("a rematch in a Room", () => {
	/** What the ledger says of the rematch. */
	const status = () =>
		within(screen.getByRole("group", { name: "Rematch" })).getByRole("status")
			.textContent;

	it("offers a rematch the Host accepts, and a new game starts", async () => {
		const { network, host } = await renderGuestPage();
		await playToTheLedger(network, host);

		fireEvent.click(screen.getByRole("button", { name: "Rematch" }));
		expect(status()).toBe("Rematch offered. Waiting for your opponent…");
		expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
		await deliver(network);
		expect(host.rematch).toBe("received");

		host.acceptRematch();
		await deliver(network);

		expect(result()).not.toBeInTheDocument();
		expect(await table()).toBeInTheDocument();
		expect(host.game).toBe(2);
	});

	it("accepts the Host's offer from the ledger", async () => {
		const { network, host } = await renderGuestPage();
		await playToTheLedger(network, host);

		host.offerRematch();
		await deliver(network);
		expect(status()).toBe("Your opponent wants a rematch");
		fireEvent.click(screen.getByRole("button", { name: "Accept" }));
		await deliver(network);

		expect(result()).not.toBeInTheDocument();
		expect(await table()).toBeInTheDocument();
		expect(host.game).toBe(2);
	});

	it("says when the Host declines, then when it leaves the Room", async () => {
		const { network, host } = await renderGuestPage();
		await playToTheLedger(network, host);
		fireEvent.click(screen.getByRole("button", { name: "Rematch" }));
		await deliver(network);

		host.declineRematch();
		await deliver(network);
		expect(status()).toBe("Your opponent declined the rematch.");
		expect(screen.getByRole("button", { name: "Rematch" })).toBeEnabled();

		host.leave();
		await deliver(network);
		expect(status()).toBe("Your opponent left the Room.");
		expect(screen.getByRole("button", { name: "Rematch" })).toBeDisabled();
	});

	it("tells the Host when the Guest leaves for the start menu", async () => {
		const { network, host, router } = await renderGuestPage();
		await playToTheLedger(network, host);

		fireEvent.click(screen.getByRole("link", { name: "Main menu" }));
		await waitFor(() => expect(router.state.location.pathname).toBe("/"));
		await deliver(network);

		expect(host.rematch).toBe("left");
	});
});

describe("the Room's state cards", () => {
	it.each([
		["English", "Connecting to the game server…", "Main menu"],
		["Portuguese", "Conectando ao servidor do jogo…", "Menu principal"],
		["Spanish", "Conectando con el servidor del juego…", "Menú principal"],
	] as const)("shows Connecting in %s", async (language, title, mainMenu) => {
		useSettings.setState({ language });
		const { container, router } = renderRoom(roomPath, null);

		const card = await screen.findByRole(
			"dialog",
			{ name: title },
			{ timeout: 10_000 },
		);
		const menu = within(card).getByRole("link", { name: mainMenu });
		await waitFor(() => expect(menu).toHaveFocus());
		expect(await axe(container)).toHaveNoViolations();

		fireEvent.click(menu);
		expect(router.state.location.pathname).toBe("/");
	});

	it.each([
		["English", "Joining the Room…"],
		["Portuguese", "Entrando na Sala…"],
		["Spanish", "Entrando en la Sala…"],
	] as const)("shows Joining in %s", async (language, title) => {
		useSettings.setState({ language });
		const network = createFakeRoomNetwork();
		openHost(network);
		const { container } = renderRoom(roomPath, network);

		expect(
			await screen.findByRole("dialog", { name: title }, { timeout: 10_000 }),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([
		[
			"English",
			"This Room is already in a game",
			"Two players are already playing here. You can open a Room of your own and invite someone.",
			"Start my own game",
			"Main menu",
			"Joining the Room…",
		],
		[
			"Portuguese",
			"Esta Sala já está em jogo",
			"Já há duas pessoas jogando aqui. Você pode abrir sua própria Sala e convidar alguém.",
			"Começar meu jogo",
			"Menu principal",
			"Entrando na Sala…",
		],
		[
			"Spanish",
			"Esta Sala ya está en juego",
			"Ya hay dos personas jugando aquí. Puedes abrir tu propia Sala e invitar a alguien.",
			"Empezar mi partida",
			"Menú principal",
			"Entrando en la Sala…",
		],
	] as const)(
		"shows Room full to a third browser in %s",
		async (language, title, body, startOwn, mainMenu, joining) => {
			useSettings.setState({ language });
			const network = createFakeRoomNetwork();
			openHost(network);
			await wait(0);
			openGuest(network);
			await wait(0);
			network.deliver();
			const { container, router } = renderRoom(roomPath, network);
			await screen.findByRole("dialog", { name: joining }, { timeout: 10_000 });

			await deliver(network);

			const card = await screen.findByRole("dialog", { name: title });
			expect(card).toHaveAccessibleDescription(body);
			const start = within(card).getByRole("link", { name: startOwn });
			await waitFor(() => expect(start).toHaveFocus());
			expect(
				within(card).getByRole("link", { name: mainMenu }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();

			fireEvent.click(start);
			await waitFor(() =>
				expect(router.state.location.pathname).toBe("/versus"),
			);
		},
	);

	it.each([
		["English", "Your versions differ", "Refresh", "Main menu"],
		[
			"Portuguese",
			"Suas versões são diferentes",
			"Atualizar",
			"Menu principal",
		],
		["Spanish", "Las versiones no coinciden", "Recargar", "Menú principal"],
	] as const)(
		"shows Versions differ to the Guest in %s",
		async (language, title, refresh, mainMenu) => {
			useSettings.setState({ language });
			const reload = vi
				.spyOn(window.location, "reload")
				.mockImplementation(() => {});
			const { network, container } = await renderGuestPage({ version: 0 });

			await deliver(network);

			const card = await screen.findByRole("dialog", { name: title });
			const button = within(card).getByRole("button", { name: refresh });
			await waitFor(() => expect(button).toHaveFocus());
			expect(
				within(card).getByRole("link", { name: mainMenu }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();

			fireEvent.click(button);
			expect(reload).toHaveBeenCalled();
		},
	);

	it("shows Versions differ to the Host too, and the game doesn't start", async () => {
		const { network } = await renderHostPage();

		openGuest(network ?? fail(), { version: 0 });
		await wait(0);
		await deliver(network ?? fail());

		expect(
			await screen.findByRole("dialog", { name: "Your versions differ" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("group", { name: "You" }),
		).not.toBeInTheDocument();
	});
});

describe("a Room whose connection drops", () => {
	/** The Host's page with a game on, and the Guest it plays. */
	const renderHostGame = async (language: Language = "English") => {
		const page = await renderHostPage(language);
		const network = page.network ?? fail();
		const keep = memoryKeep<string>();
		const transport = network.channel.visitor();
		createGuestSession({ ...shared, keep, transport });
		await wait(0);
		await deliver(network);
		await screen.findByTestId("instruction", {}, { timeout: 10_000 });
		return {
			...page,
			network,
			/** The Guest's page goes away without a word. */
			dropGuest: async () => {
				network.channel.vanish(transport);
				await deliver(network);
			},
			/** The Guest is back, as after a refresh. */
			returnGuest: async () => {
				openGuest(network, { keep });
				await wait(0);
				await deliver(network);
			},
		};
	};

	/** The Guest's page with a game on, then without its Host. */
	const renderLostGuest = async (language: Language = "English") => {
		useSettings.setState({ language });
		const page = await renderGuestPage({ seed: seedWhereFirst(1) });
		await deliver(page.network);
		await screen.findByTestId("instruction", {}, { timeout: 10_000 });
		await wait(1);
		const scores = screen.getByRole("banner").textContent;
		page.network.channel.vanish(page.network.channel.host);
		await deliver(page.network);
		return { ...page, scores };
	};

	const chip = () => within(screen.getByRole("banner")).getByRole("status");

	it("opens Settings while the table is locked, and leaves it locked", async () => {
		await renderLostGuest();
		const line = instruction();

		const panel = openSettings();
		fireEvent.click(within(panel).getByRole("switch", { name: "Music" }));

		expect(useSettings.getState().music).toBe(false);
		expect(chip()).toHaveTextContent("Reconnecting…");
		expect(instruction()).toBe(line);
		expect(panel).toBeVisible();
	});

	it("opens Settings behind the Opponent disconnected card", async () => {
		const { dropGuest } = await renderHostGame();
		await dropGuest();
		await wait(5_000);
		expect(
			screen.getByRole("dialog", { name: "Your opponent disconnected" }),
		).toBeInTheDocument();

		fireEvent.click(
			within(openSettings()).getByRole("switch", { name: "Sound effects" }),
		);

		expect(useSettings.getState().soundEffects).toBe(false);
		expect(
			screen.getByRole("dialog", { name: "Your opponent disconnected" }),
		).toBeInTheDocument();
	});

	it.each([
		[
			"English",
			"Reconnecting…",
			"Connection lost. The table is locked until you’re back.",
		],
		[
			"Portuguese",
			"Reconectando…",
			"Conexão perdida. A mesa fica bloqueada até você voltar.",
		],
		[
			"Spanish",
			"Reconectando…",
			"Conexión perdida. La mesa queda bloqueada hasta que vuelvas.",
		],
	] as const)(
		"shows the Reconnecting chip over a locked table in %s",
		async (language, reconnecting, line) => {
			const { container } = await renderLostGuest(language);

			expect(chip()).toHaveTextContent(reconnecting);
			expect(instruction()).toBe(line);
			// It was this side's Draw step: no step shows, and no key plays.
			expect(
				within(screen.getByRole("banner")).queryByRole("list"),
			).not.toBeInTheDocument();
			press("d");
			expect(instruction()).toBe(line);
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it.each([
		[
			"English",
			"The game has ended",
			"Your opponent couldn’t reconnect in time.",
			"New game",
			"Main menu",
		],
		[
			"Portuguese",
			"O jogo terminou",
			"Seu adversário não conseguiu reconectar a tempo.",
			"Novo jogo",
			"Menu principal",
		],
		[
			"Spanish",
			"La partida terminó",
			"Tu rival no pudo reconectarse a tiempo.",
			"Nueva partida",
			"Menú principal",
		],
	] as const)(
		"says the Room ended when nobody is back in 2 min, in %s",
		async (language, title, reason, newGame, mainMenu) => {
			const { container, network, router } = await renderLostGuest(language);
			for (let passed = 0; passed < 122; passed += 1) {
				await wait(1_000);
				await deliver(network);
			}

			const card = await screen.findByRole("dialog", { name: title });
			expect(card).toHaveAccessibleDescription(reason);
			const button = within(card).getByRole("link", { name: newGame });
			await waitFor(() => expect(button).toHaveFocus());
			expect(
				within(card).getByRole("link", { name: mainMenu }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();

			// The game is over: nothing asks before leaving.
			fireEvent.click(button);
			await waitFor(() =>
				expect(router.state.location.pathname).toBe("/versus"),
			);
		},
	);

	it.each([
		[
			"English",
			"Opponent reconnecting…",
			"Waiting for your opponent.",
			"Your opponent disconnected",
			"They may be on their way back. The game is saved, so you can wait as long as you like.",
			"Keep waiting",
			"End game",
			"Waiting for your opponent to reconnect…",
		],
		[
			"Portuguese",
			"Adversário reconectando…",
			"Aguardando seu adversário.",
			"Seu adversário se desconectou",
			"Talvez a conexão volte logo. O jogo está salvo, então você pode esperar o quanto quiser.",
			"Continuar esperando",
			"Encerrar jogo",
			"Aguardando a reconexão do adversário…",
		],
		[
			"Spanish",
			"Tu rival se está reconectando…",
			"Esperando a tu rival.",
			"Tu rival se desconectó",
			"Quizá vuelva enseguida. La partida está guardada, así que puedes esperar todo lo que quieras.",
			"Seguir esperando",
			"Terminar partida",
			"Esperando a que tu rival se reconecte…",
		],
	] as const)(
		"asks the Host to keep waiting or end the game in %s",
		async (
			language,
			reconnecting,
			line,
			title,
			body,
			keepWaiting,
			endGame,
			awaited,
		) => {
			const { container, dropGuest, returnGuest } =
				await renderHostGame(language);
			await dropGuest();
			expect(chip()).toHaveTextContent(reconnecting);
			expect(instruction()).toBe(line);
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

			await wait(5_000);
			const card = screen.getByRole("dialog", { name: title });
			expect(card).toHaveAccessibleDescription(body);
			const keep = within(card).getByRole("button", { name: keepWaiting });
			expect(keep).toHaveFocus();
			expect(
				within(card).getByRole("button", { name: endGame }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();

			fireEvent.click(keep);
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			expect(chip()).toHaveTextContent(awaited);
			// Focus stays by the chip, not on End game: a second Enter is safe.
			expect(chip()).toHaveFocus();
			expect(screen.getByRole("button", { name: endGame })).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();

			await returnGuest();
			expect(screen.queryByText(awaited)).not.toBeInTheDocument();
			expect(
				screen.queryByRole("button", { name: endGame }),
			).not.toBeInTheDocument();
		},
	);

	it.each(["the card", "the chip"])(
		"ends the game from %s without asking again",
		async (place) => {
			const { router, dropGuest } = await renderHostGame();
			await dropGuest();
			await wait(5_000);
			if (place === "the chip")
				fireEvent.click(screen.getByRole("button", { name: "Keep waiting" }));

			fireEvent.click(screen.getByRole("button", { name: "End game" }));

			await waitFor(() =>
				expect(router.state.location.pathname).toBe("/versus"),
			);
		},
	);

	it("closes the Room for good when the Host ends the game", async () => {
		const { id, router, dropGuest } = await renderHostGame();
		await dropGuest();
		await wait(5_000);
		fireEvent.click(screen.getByRole("button", { name: "End game" }));
		await waitFor(() => expect(router.state.location.pathname).toBe("/versus"));

		// Back on the link, no new game waits for the opponent to fall into.
		await waitFor(() => expect(hostsRoom(id)).toBe(false));
	});

	it("leaves focus in the leave prompt when the opponent's card comes up", async () => {
		const { dropGuest } = await renderHostGame();
		await dropGuest();
		leaveFromSettings();
		const stay = within(await screen.findByRole("alertdialog")).getByRole(
			"button",
			{ name: "Keep playing" },
		);
		expect(stay).toHaveFocus();

		await wait(5_000);
		expect(
			screen.getByRole("dialog", { name: "Your opponent disconnected" }),
		).toBeInTheDocument();
		expect(stay).toHaveFocus();
	});

	it.each([
		[
			"English",
			"This Room is open in another tab",
			"The Room carries on there. Close this tab, or bring the Room back here.",
			"Play here",
			"Main menu",
		],
		[
			"Portuguese",
			"Esta Sala está aberta em outra aba",
			"A Sala continua por lá. Feche esta aba ou traga a Sala de volta para cá.",
			"Jogar aqui",
			"Menu principal",
		],
		[
			"Spanish",
			"Esta Sala está abierta en otra pestaña",
			"La Sala continúa allí. Cierra esta pestaña o trae la Sala de vuelta aquí.",
			"Jugar aquí",
			"Menú principal",
		],
	] as const)(
		"gives the Room up to another tab, and takes it back, in %s",
		async (language, title, body, playHere, mainMenu) => {
			const { container, network, id } = await renderHostGame(language);
			const other = createRoom({
				roomId: id,
				role: "host",
				network: network.browser(),
			});

			const card = await screen.findByRole("dialog", { name: title });
			expect(card).toHaveAccessibleDescription(body);
			const button = within(card).getByRole("button", { name: playHere });
			await waitFor(() => expect(button).toHaveFocus());
			expect(
				within(card).getByRole("link", { name: mainMenu }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();

			fireEvent.click(button);
			expect(await screen.findByTestId("instruction")).toBeInTheDocument();
			await waitFor(() =>
				expect(other.store.getState().phase).toBe("handedOver"),
			);
			other.close();
			expect(hostsRoom(id)).toBe(true);
		},
	);

	it("tells the Guest when the Host leaves in the middle of the game", async () => {
		const { network, host } = await renderGuestPage();
		await deliver(network);
		await table();

		host.leave();
		await deliver(network);

		expect(
			await screen.findByRole("dialog", { name: "The game has ended" }),
		).toHaveAccessibleDescription("Your opponent ended the game.");
	});

	it("resumes the Host's game after a refresh, on the same link", async () => {
		const { network, id, unmount } = await renderHostGame();
		const kept = { ...localStorage };
		const hand = () =>
			within(screen.getByRole("banner")).getByRole("group", {
				name: "Opponent",
			}).textContent;
		const before = hand();
		// A refresh takes the page away without leaving the Room.
		network.channel.vanish(network.channel.host);
		unmount();
		for (const [key, value] of Object.entries(kept))
			localStorage.setItem(key, value as string);

		renderRoom(`/room/${id}`, network);
		await table();
		expect(hand()).toBe(before);
	});

	it("shows Reconnecting to a Guest that refreshed, until its table is back", async () => {
		const { container, network, host, unmount } = await renderGuestPage();
		await deliver(network);
		await table();
		const kept = { ...localStorage };
		unmount();
		for (const [key, value] of Object.entries(kept))
			localStorage.setItem(key, value as string);
		expect(host.game).toBe(1);

		renderRoom(roomPath, network);
		const card = await screen.findByRole("dialog", { name: "Reconnecting…" });
		expect(
			within(card).getByRole("link", { name: "Main menu" }),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("checks on its connection when the page comes back into view", async () => {
		const { network } = await renderGuestPage();
		await deliver(network);
		await table();
		// The connection is dead, but nothing has said so: no message arrives.
		document.dispatchEvent(new Event("visibilitychange"));
		await wait(3_000);

		expect(chip()).toHaveTextContent("Reconnecting…");
	});

	it("rejoins a Room it gave up on when the page comes back into view", async () => {
		const { network } = await renderLostGuest();
		for (let passed = 0; passed < 122; passed += 1) {
			await wait(1_000);
			await deliver(network);
		}
		await screen.findByRole("dialog", { name: "The game has ended" });

		document.dispatchEvent(new Event("visibilitychange"));
		expect(
			await screen.findByRole("dialog", { name: "Reconnecting…" }),
		).toBeInTheDocument();
	});
});

describe("a Room that can't be reached", () => {
	it.each([
		[
			"English",
			"Room not found",
			"This link doesn’t lead to an open Room. It may have ended, or the link may be incomplete.",
			"Start my own game",
			"Main menu",
		],
		[
			"Portuguese",
			"Sala não encontrada",
			"Este link não leva a uma Sala aberta. Ela pode ter terminado, ou o link pode estar incompleto.",
			"Começar meu jogo",
			"Menu principal",
		],
		[
			"Spanish",
			"Sala no encontrada",
			"Este enlace no lleva a una Sala abierta. Puede que haya terminado, o que el enlace esté incompleto.",
			"Empezar mi partida",
			"Menú principal",
		],
	] as const)(
		"shows Room not found in %s",
		async (language, title, body, startOwn, mainMenu) => {
			useSettings.setState({ language });
			const network = createFakeRoomNetwork();
			const { container, router } = renderRoom(roomPath, network);
			await screen.findByRole("dialog", {}, { timeout: 10_000 });
			for (let passed = 0; passed < 16; passed += 1) {
				await wait(1_000);
				await deliver(network);
			}

			const card = await screen.findByRole("dialog", { name: title });
			expect(card).toHaveAccessibleDescription(body);
			const start = within(card).getByRole("link", { name: startOwn });
			await waitFor(() => expect(start).toHaveFocus());
			expect(
				within(card).getByRole("link", { name: mainMenu }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();
			fireEvent.click(start);
			await waitFor(() =>
				expect(router.state.location.pathname).toBe("/versus"),
			);
		},
	);

	it.each([
		[
			"English",
			"We couldn’t reach your friend",
			"Some networks block direct connections. Try another network, such as mobile data, or play the Computer meanwhile.",
			"Play the Computer",
			"Try again",
		],
		[
			"Portuguese",
			"Não conseguimos conectar vocês",
			"Algumas redes bloqueiam conexões diretas. Tente outra rede, como os dados móveis, ou jogue contra o Computador enquanto isso.",
			"Jogar contra o Computador",
			"Tentar de novo",
		],
		[
			"Spanish",
			"No pudimos conectarlos",
			"Algunas redes bloquean las conexiones directas. Prueba con otra red, como los datos móviles, o juega contra la Computadora mientras tanto.",
			"Jugar contra la Computadora",
			"Reintentar",
		],
	] as const)(
		"offers the Computer, or another try, when the friend can't be reached in %s",
		async (language, title, body, computer, again) => {
			useSettings.setState({ language });
			const network = createFakeRoomNetwork();
			openHost(network);
			network.channel.blocked = true;
			const { container, router } = renderRoom(roomPath, network);
			await screen.findByRole("dialog", {}, { timeout: 10_000 });
			await deliver(network);
			await wait(20_000);

			const card = await screen.findByRole("dialog", { name: title });
			expect(card).toHaveAccessibleDescription(body);
			const play = within(card).getByRole("link", { name: computer });
			await waitFor(() => expect(play).toHaveFocus());
			expect(await axe(container)).toHaveNoViolations();

			// Another network: this time it opens.
			network.channel.blocked = false;
			fireEvent.click(within(card).getByRole("button", { name: again }));
			await wait(0);
			await deliver(network);
			expect(await screen.findByTestId("instruction")).toBeInTheDocument();
			expect(router.state.location.pathname).toBe(roomPath);
		},
	);

	it.each([
		[
			"English",
			"Still trying. The server can be slow to answer.",
			"We couldn’t reach the game server",
		],
		[
			"Portuguese",
			"Ainda tentando. O servidor pode demorar para responder.",
			"Não conseguimos acessar o servidor do jogo",
		],
		[
			"Spanish",
			"Seguimos intentándolo. El servidor puede tardar en responder.",
			"No pudimos acceder al servidor del juego",
		],
	] as const)(
		"says it is still trying the server, then gives up, in %s",
		async (language, stillTrying, title) => {
			useSettings.setState({ language });
			const network = createFakeRoomNetwork();
			network.channel.signalling = "silent";
			const { container } = renderRoom(roomPath, network);
			await screen.findByRole("dialog", {}, { timeout: 10_000 });

			await wait(10_000);
			expect(screen.getByRole("dialog")).toHaveAccessibleDescription(
				stillTrying,
			);
			expect(await axe(container)).toHaveNoViolations();

			await wait(50_000);
			expect(
				await screen.findByRole("dialog", { name: title }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it("says so when the Room's network code doesn't load", async () => {
		const router = createMemoryRouter(
			appRoutes({
				showUnfinishedModes: true,
				historic,
				roomNetwork: () => Promise.reject(new Error("offline")),
			}),
			{ initialEntries: [roomPath] },
		);
		render(<RouterProvider router={router} />);
		expect(
			await screen.findByRole(
				"dialog",
				{ name: "We couldn’t reach the game server" },
				{ timeout: 10_000 },
			),
		).toBeInTheDocument();
	});
});

/** Fails a test that reaches a place it shouldn't. */
function fail(): never {
	throw new Error("Unexpected");
}
