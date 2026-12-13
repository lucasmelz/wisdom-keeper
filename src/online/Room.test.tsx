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
import {
	type FakeRoomNetwork,
	createFakeRoomNetwork,
	offlineRoomNetwork,
} from "./fakeRoomNetwork";
import { createGuestSession } from "./session/guestSession";
import { type HostSession, createHostSession } from "./session/hostSession";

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

/** A Host waiting in the Room for the page to join it as its Guest. */
const openHost = (
	network: FakeRoomNetwork,
	options: { seed?: number; version?: number } = {},
): HostSession =>
	createHostSession({
		transport: network.channel.host,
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

		createGuestSession({ transport: network?.channel.visitor() ?? fail() });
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

	it("asks before leaving a game in progress", async () => {
		const { network } = await renderGuestPage();
		await deliver(network);
		await table();

		fireEvent.click(screen.getByRole("button", { name: "Leave" }));

		expect(
			await screen.findByRole("alertdialog", { name: "Leave this game?" }),
		).toBeInTheDocument();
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
			createGuestSession({ transport: network.channel.visitor() });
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

		createGuestSession({
			transport: network?.channel.visitor() ?? fail(),
			version: 0,
		});
		await deliver(network ?? fail());

		expect(
			await screen.findByRole("dialog", { name: "Your versions differ" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("group", { name: "You" }),
		).not.toBeInTheDocument();
	});
});

/** Fails a test that reaches a place it shouldn't. */
function fail(): never {
	throw new Error("Unexpected");
}
