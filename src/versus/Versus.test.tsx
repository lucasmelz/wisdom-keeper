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
import { appRoutes } from "../app/routes";
import { defaultSettings, useSettings } from "../app/settings";
import { type Seat, createGame, defaultRules } from "../engine";
import { offlineRoomNetwork } from "../online/fakeRoomNetwork";
import { axe } from "../test/axe";

// Versus mode against the Computer through the app's routes, played with the
// keyboard. The 3D table never starts a WebGL context in happy-dom, so these
// tests follow the game through its HTML: the scoreboard bar, the step
// chips, the instruction line and the popups.

const historic = async () => ({ Component: () => <h1>Historic</h1> });

/** The first seed whose game starts with this side: 0 is you. */
const seedWhereFirst = (seat: Seat) => {
	for (let seed = 1; ; seed++) {
		if (createGame(seed, defaultRules).firstSeat === seat) return seed;
	}
};

/** Opens `#/versus` on its setup page, every game dealt from this seed. */
const renderSetup = async (seed: number) => {
	vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
		if (array instanceof Uint32Array) array[0] = seed;
		return array;
	});
	const router = createMemoryRouter(
		appRoutes({
			showUnfinishedModes: true,
			historic,
			roomNetwork: offlineRoomNetwork,
		}),
		{ initialEntries: ["/", "/versus"], initialIndex: 1 },
	);
	const view = render(<RouterProvider router={router} />);
	// The first visit loads the lazy chunk, three.js included.
	await screen.findByRole(
		"heading",
		{ name: "Who will you play?" },
		{ timeout: 10_000 },
	);
	return { router, ...view };
};

/** Presses the Start seal and waits for the table. */
const start = async () => {
	fireEvent.click(screen.getByRole("button", { name: "Start the game" }));
	await screen.findByRole("group", { name: "You" });
	// Lets React run the table's effects (its key listener) under fake timers.
	await act(() => vi.advanceTimersByTimeAsync(1));
};

/**
 * Opens `#/versus` and starts a game dealt from this seed, after making
 * any other choices on the setup page.
 */
const renderVersus = async (seed: number, choose: () => void = () => {}) => {
	const view = await renderSetup(seed);
	choose();
	await start();
	return view;
};

const press = (key: string) =>
	fireEvent.keyDown(document.activeElement ?? document.body, { key });

/** Lets the Computer take its whole turn. */
const computerTakesItsTurn = () =>
	act(() => {
		for (let i = 0; i < 10 && computerThinking(); i++) {
			vi.advanceTimersByTime(1000);
		}
	});

/** True while the bar's chip shows the Computer thinking. */
const computerThinking = () =>
	within(screen.getByRole("banner")).queryByText("Computer is thinking…") !==
	null;

const currentStep = () =>
	screen
		.queryByRole("list", { name: "Your turn" })
		?.querySelector('[aria-current="step"]')?.textContent ?? null;

const instruction = () => screen.getByTestId("instruction").textContent;

const result = () =>
	screen.queryByRole("heading", { name: /^(You win!|You lose|Draw)$/ });

/** Plays every turn by keyboard until the game is over. */
const playToTheEnd = () => {
	for (let turn = 0; turn < 300 && !result(); turn++) {
		if (computerThinking()) {
			computerTakesItsTurn();
		} else if (screen.queryByRole("dialog", { name: "Discard 1 Card" })) {
			press("1");
			press("Enter");
		} else if (currentStep() === "Draw") {
			// The Deck while it lasts, then the Agora.
			press("d");
			for (const slot of ["1", "2", "3"])
				if (currentStep() === "Draw") press(slot);
		} else {
			// Play the first Card in the Hand.
			press("1");
			press("Enter");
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

describe("a game against the Computer", () => {
	it("is played to the end with the keyboard alone", async () => {
		await renderVersus(seedWhereFirst(0));

		playToTheEnd();

		expect(result()).toBeInTheDocument();
	});

	it("starts on your Draw step when you go first", async () => {
		const { container } = await renderVersus(seedWhereFirst(0));

		expect(currentStep()).toBe("Draw");
		expect(instruction()).toBe(
			"Draw a Card: drag or tap the Deck (D) or an Agora Card (1–3).",
		);
		expect(
			within(screen.getByRole("group", { name: "Computer" })).getByText(
				"Hand 5 · 0 Combinations",
			),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("moves from Draw to Play, lifts a Card and plays it", async () => {
		await renderVersus(seedWhereFirst(0));

		press("d");
		expect(currentStep()).toBe("Play");
		expect(instruction()).toBe(
			"Play a Card: drag one from your Hand to your Area, or tap one to lift it (1–6). Or play nothing (P).",
		);

		press("2");
		expect(instruction()).toBe(
			"Play a Card into your Area: tap it again or tap your Area, or press Enter. Or play nothing (P).",
		);

		press("Enter");
		expect(computerThinking()).toBe(true);
	});

	it("plays nothing with the Play nothing button", async () => {
		await renderVersus(seedWhereFirst(0));
		press("d");

		fireEvent.click(screen.getByRole("button", { name: "Play nothing (P)" }));

		expect(computerThinking()).toBe(true);
	});

	it("locks the table during the Computer's turn", async () => {
		await renderVersus(seedWhereFirst(1));

		expect(computerThinking()).toBe(true);
		expect(screen.queryByRole("list", { name: "Your turn" })).toBeNull();
		expect(instruction()).toBe(
			"The Computer is taking its turn. The table is locked.",
		);
		expect(
			screen.queryByRole("button", { name: "Play nothing (P)" }),
		).not.toBeInTheDocument();

		press("d");
		press("p");
		expect(computerThinking()).toBe(true);

		computerTakesItsTurn();

		expect(currentStep()).toBe("Draw");
		expect(
			within(screen.getByRole("group", { name: "Computer" })).getByText(
				/^Hand [56] · 0 Combinations$/,
			),
		).toBeInTheDocument();
	});

	it("asks to discard 1 Card once the Hand is over the limit", async () => {
		await renderVersus(seedWhereFirst(0));

		// Holding back three turns running: 5 + 3 Cards.
		for (let turn = 0; turn < 3; turn++) {
			press("d");
			press("p");
			computerTakesItsTurn();
		}

		const card = screen.getByRole("dialog", { name: "Discard 1 Card" });
		expect(card).toHaveFocus();
		expect(card).toHaveTextContent("You hold 8 Cards and the limit is 7.");
		expect(currentStep()).toBe("Discard");
		expect(instruction()).toBe("Discard step: pick 1 Card from your Hand.");
		expect(
			screen.queryByRole("button", { name: "Play nothing (P)" }),
		).toBeNull();

		press("8");
		const discard = within(card).getByRole("button", { name: /^Discard / });
		fireEvent.click(discard);

		expect(screen.queryByRole("dialog", { name: "Discard 1 Card" })).toBeNull();
		expect(computerThinking()).toBe(true);
	});

	it("leaves a digit that draws nothing to the browser", async () => {
		await renderVersus(seedWhereFirst(0));

		const handled = !fireEvent.keyDown(document.body, { key: "9" });

		expect(handled).toBe(false);
		expect(currentStep()).toBe("Draw");
	});

	it("enlarges any face-up Card from the keyboard, stepping with the arrows", async () => {
		await renderVersus(seedWhereFirst(0));

		press("e");
		const first = screen.getByRole("figure").getAttribute("aria-label");
		expect(first).toBeTruthy();

		press("ArrowRight");
		const second = screen.getByRole("figure").getAttribute("aria-label");
		expect(second).not.toBe(first);
		press("ArrowLeft");
		expect(screen.getByRole("figure")).toHaveAttribute("aria-label", first);

		press("Escape");
		expect(screen.queryByRole("figure")).toBeNull();
		expect(currentStep()).toBe("Draw");
	});

	it("opens the shortcuts with ?, and game keys wait while it is open", async () => {
		await renderVersus(seedWhereFirst(0));

		press("?");
		expect(
			screen.getByRole("dialog", { name: "Keyboard shortcuts" }),
		).toBeInTheDocument();
		press("d");
		expect(currentStep()).toBe("Draw");

		press("Escape");
		expect(screen.queryByRole("dialog")).toBeNull();
		press("d");
		expect(currentStep()).toBe("Play");
	});

	it("plays a lifted Card with Enter after the shortcuts close by mouse", async () => {
		await renderVersus(seedWhereFirst(0));
		const help = screen.getByRole("button", { name: "Keyboard shortcuts (?)" });
		help.focus();
		fireEvent.click(help);
		fireEvent.click(screen.getByRole("button", { name: "Close" }));
		expect(help).toHaveFocus();

		press("d");
		press("1");
		press("Enter");

		expect(computerThinking()).toBe(true);
	});

	it("opens the shortcuts from the ? button", async () => {
		await renderVersus(seedWhereFirst(0));

		fireEvent.click(
			screen.getByRole("button", { name: "Keyboard shortcuts (?)" }),
		);

		expect(
			screen.getByRole("dialog", { name: "Keyboard shortcuts" }),
		).toBeInTheDocument();
	});
});

describe("screen-reader play", () => {
	/** The live region's newest entry. */
	const lastSaid = () =>
		Array.from(
			screen.getByRole("log").querySelectorAll("p"),
			(p) => p.textContent,
		).at(-1);

	it.each<[Seat, string]>([
		[0, "Your turn: Draw."],
		[1, "Computer is thinking…"],
	])(
		"explains the game, then says who starts, Seat %i going first",
		async (first, turn) => {
			await renderVersus(seedWhereFirst(first));

			const [start] = Array.from(
				screen.getByRole("log").querySelectorAll("p"),
				(p) => p.textContent,
			);
			expect(start).toMatch(
				/^Versus the Computer\. Score points with Combinations/,
			);
			expect(start).toMatch(new RegExp(` ${turn}$`));
		},
	);

	it("announces each move and whose turn it is", async () => {
		await renderVersus(seedWhereFirst(0));

		press("d");
		expect(lastSaid()).toMatch(/^You draw .+ from the Deck\.$/);

		press("1");
		press("Enter");
		expect(lastSaid()).toMatch(/^You play .+\. Computer is thinking…$/);

		computerTakesItsTurn();
		expect(lastSaid()).toMatch(/^Computer plays? .+\. Your turn: Draw\.$/);
	});

	it("reads the table aloud with T, even on the Computer's turn", async () => {
		await renderVersus(seedWhereFirst(1));
		expect(computerThinking()).toBe(true);

		press("t");

		expect(lastSaid()).toMatch(
			/^Your Hand: 1 .+, 5 .+\. Agora: 1 .+\. Deck · \d+ left\. Your Area: empty\. Computer’s Area: .+\.$/,
		);
	});

	it("reads the table again on each press", async () => {
		await renderVersus(seedWhereFirst(0));

		press("t");
		const table = lastSaid();
		press("T");

		const entries = screen.getByRole("log").querySelectorAll("p");
		expect(entries).toHaveLength(3);
		expect(entries[2]?.textContent).toBe(table);
	});
});

describe("the board view", () => {
	const button = (name: string) =>
		screen.getByRole("button", { name }) as HTMLButtonElement;

	it("starts on the whole table: nothing to zoom out of", async () => {
		await renderVersus(seedWhereFirst(0));

		expect(button("Zoom in (+)").disabled).toBe(false);
		expect(button("Zoom out (−)").disabled).toBe(true);
		expect(button("See the whole table (0)").disabled).toBe(true);
		expect(screen.getByText("Scroll or pinch to zoom in")).toBeInTheDocument();
	});

	it("zooms in with +, and back to the whole table with 0", async () => {
		await renderVersus(seedWhereFirst(0));

		press("+");
		expect(button("Zoom out (−)").disabled).toBe(false);
		expect(
			screen.getByText("Drag the table to look around"),
		).toBeInTheDocument();

		press("0");
		expect(button("Zoom out (−)").disabled).toBe(true);
	});

	it("zooms in only so far, with the buttons", async () => {
		await renderVersus(seedWhereFirst(0));

		for (let i = 0; i < 10; i++) fireEvent.click(button("Zoom in (+)"));
		expect(button("Zoom in (+)").disabled).toBe(true);

		fireEvent.click(button("See the whole table (0)"));
		expect(button("Zoom in (+)").disabled).toBe(false);
		expect(button("Zoom out (−)").disabled).toBe(true);
	});

	it("leaves the game's keys alone: 0 and − draw nothing", async () => {
		await renderVersus(seedWhereFirst(0));

		press("0");
		press("-");

		expect(currentStep()).toBe("Draw");
	});
});

describe("the setup page", () => {
	it("opens first, with the Computer on Normal chosen", async () => {
		const { container } = await renderSetup(seedWhereFirst(0));

		expect(screen.getByRole("radio", { name: /The Computer/ })).toHaveFocus();
		expect(screen.getByRole("radio", { name: /Normal/ })).toHaveAttribute(
			"aria-checked",
			"true",
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("starts a game with Enter, on the difficulty chosen", async () => {
		await renderSetup(seedWhereFirst(0));
		fireEvent.click(screen.getByRole("radio", { name: /Hard/ }));

		press("Enter");
		await screen.findByRole("group", { name: "You" });

		expect(screen.getByRole("group", { name: "Computer" })).toHaveTextContent(
			"Hard",
		);
		expect(currentStep()).toBe("Draw");
	});

	it("opens a Room for a friend online", async () => {
		const { router } = await renderSetup(seedWhereFirst(0));

		fireEvent.click(screen.getByRole("radio", { name: /A friend online/ }));
		fireEvent.click(screen.getByRole("button", { name: "Start the game" }));

		await waitFor(() =>
			expect(router.state.location.pathname).toMatch(/^\/room\/.+/),
		);
	});

	it("leaves for the main menu", async () => {
		const { router } = await renderSetup(seedWhereFirst(0));

		fireEvent.click(screen.getByRole("button", { name: "Settings" }));
		fireEvent.click(screen.getByRole("link", { name: "Initial menu" }));

		await screen.findByText("Click to Start");
		expect(router.state.location.pathname).toBe("/");
	});
});

/**
 * Far less than the Computer's shortest pause to think, but enough for a
 * chain of timers: fake timers set during a tick never fire at 0 ms.
 */
const briefly = 50;

describe("a Fast opponent", () => {
	const fast = () =>
		fireEvent.click(screen.getByRole("switch", { name: /Fast opponent/ }));

	it("takes its whole turn without pausing", async () => {
		await renderVersus(seedWhereFirst(0), fast);

		press("d");
		press("p");
		act(() => {
			vi.advanceTimersByTime(briefly);
		});

		expect(computerThinking()).toBe(false);
		expect(currentStep()).toBe("Draw");
	});

	it("is off by default: the Computer pauses to think", async () => {
		await renderVersus(seedWhereFirst(0));

		press("d");
		press("p");
		act(() => {
			vi.advanceTimersByTime(briefly);
		});

		expect(computerThinking()).toBe(true);
	});
});

describe("the ledger at the end of the game", () => {
	it("shows the result, both columns and the totals, focused on Rematch", async () => {
		const { container } = await renderVersus(seedWhereFirst(0));
		playToTheEnd();

		expect(result()).toBeInTheDocument();
		const you = screen.getByRole("region", { name: "You" });
		const computer = screen.getByRole("region", { name: "Computer · Normal" });
		const score = screen.getByTestId("score").textContent ?? "";
		const [mine, theirs] = score.match(/\d+/g) ?? [];
		expect(within(you).getByTestId("total")).toHaveTextContent(
			new RegExp(`${mine}$`),
		);
		expect(within(computer).getByTestId("total")).toHaveTextContent(
			new RegExp(`${theirs}$`),
		);
		expect(
			screen.getByText(/^The ledger · \d+ turns each$/),
		).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Rematch" })).toHaveFocus();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("ignores game keys while it is shown", async () => {
		await renderVersus(seedWhereFirst(0));
		playToTheEnd();

		press("?");
		press("e");

		expect(screen.queryByRole("dialog")).toBeNull();
		expect(screen.queryByRole("figure")).toBeNull();
	});

	it("starts a rematch with the same settings", async () => {
		await renderVersus(seedWhereFirst(0), () => {
			fireEvent.click(screen.getByRole("radio", { name: /Hard/ }));
			fireEvent.click(screen.getByRole("switch", { name: /Fast opponent/ }));
		});
		playToTheEnd();

		fireEvent.click(screen.getByRole("button", { name: "Rematch" }));
		await act(() => vi.advanceTimersByTimeAsync(1));

		expect(result()).toBeNull();
		expect(currentStep()).toBe("Draw");
		const computer = screen.getByRole("group", { name: "Computer" });
		expect(computer).toHaveTextContent("Hard");
		expect(computer).toHaveTextContent("0 Combinations");
		// Still fast.
		press("d");
		press("p");
		act(() => {
			vi.advanceTimersByTime(briefly);
		});
		expect(computerThinking()).toBe(false);
	});

	it("goes back to the setup page, keeping the choices, with Change settings", async () => {
		await renderVersus(seedWhereFirst(0), () => {
			fireEvent.click(screen.getByRole("radio", { name: /Easy/ }));
		});
		playToTheEnd();

		fireEvent.click(screen.getByRole("button", { name: "Change settings" }));

		expect(
			screen.getByRole("heading", { name: "Who will you play?" }),
		).toBeInTheDocument();
		expect(screen.getByRole("radio", { name: /Easy/ })).toHaveAttribute(
			"aria-checked",
			"true",
		);
		await start();
		expect(currentStep()).toBe("Draw");
	});

	it("leaves for the main menu without asking", async () => {
		const { router } = await renderVersus(seedWhereFirst(0));
		playToTheEnd();

		fireEvent.click(screen.getByRole("link", { name: "Main menu" }));

		await screen.findByText("Click to Start");
		expect(router.state.location.pathname).toBe("/");
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it("puts the ledger away to show the table, and brings it back", async () => {
		await renderVersus(seedWhereFirst(0));
		playToTheEnd();

		fireEvent.click(screen.getByRole("button", { name: "See the table" }));

		expect(result()).toBeNull();
		expect(screen.getByRole("group", { name: "You" })).toBeInTheDocument();
		const back = screen.getByRole("button", { name: "Back to the ledger" });
		expect(back).toHaveFocus();
		// The table's own keys work again, to look at the Cards.
		press("e");
		expect(screen.getByRole("figure")).toBeInTheDocument();
		press("Escape");

		fireEvent.click(back);

		expect(result()).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Rematch" })).toHaveFocus();
	});
});

/** Opens the Settings panel on the table. */
const openSettings = () => {
	fireEvent.click(screen.getByRole("button", { name: "Settings" }));
	return screen.getByRole("group", { name: "Settings" });
};

/** Settings, then Initial menu: the way out of a game. */
const leaveFromSettings = () =>
	fireEvent.click(
		within(openSettings()).getByRole("link", { name: "Initial menu" }),
	);

describe("the Settings menu on the table", () => {
	it("replaces Leave in the bar", async () => {
		await renderVersus(seedWhereFirst(0));

		expect(screen.getByRole("button", { name: "Settings" })).toHaveAttribute(
			"aria-expanded",
			"false",
		);
		expect(screen.queryByRole("button", { name: "Leave" })).toBeNull();
	});

	it("switches a setting without making a move", async () => {
		await renderVersus(seedWhereFirst(0));
		const before = [currentStep(), instruction()];

		const panel = openSettings();
		fireEvent.click(within(panel).getByRole("switch", { name: "Music" }));
		fireEvent.click(
			within(panel).getByRole("switch", { name: "Reduce motion" }),
		);

		expect(useSettings.getState()).toMatchObject({
			music: false,
			reduceMotion: true,
		});
		expect([currentStep(), instruction()]).toEqual(before);
		expect(panel).toBeVisible();
	});

	it("works during the Computer's turn", async () => {
		await renderVersus(seedWhereFirst(1));
		expect(computerThinking()).toBe(true);

		fireEvent.click(
			within(openSettings()).getByRole("switch", { name: "Sound effects" }),
		);

		expect(useSettings.getState().soundEffects).toBe(false);
		expect(computerThinking()).toBe(true);
	});

	it("switches the table's language at once", async () => {
		await renderVersus(seedWhereFirst(0));

		fireEvent.change(
			within(openSettings()).getByRole("combobox", { name: "Language" }),
			{ target: { value: "Spanish" } },
		);

		expect(document.documentElement.lang).toBe("es");
		expect(screen.getByRole("button", { name: "Ajustes" })).toBeInTheDocument();
		expect(document.querySelector('[aria-current="step"]')).toHaveTextContent(
			"Robar",
		);
	});

	it("keeps the game's keys from the table while it is open", async () => {
		await renderVersus(seedWhereFirst(0));
		openSettings();

		for (const key of [
			"d",
			"1",
			"Enter",
			"p",
			"e",
			"h",
			"t",
			"+",
			"ArrowRight",
		])
			press(key);

		expect(currentStep()).toBe("Draw");
		expect(screen.queryByRole("complementary")).toBeNull();
	});

	it("closes on Escape first, then Escape closes the shortcuts sheet", async () => {
		await renderVersus(seedWhereFirst(0));
		press("?");
		const sheet = screen.getByRole("dialog", { name: "Keyboard shortcuts" });

		within(openSettings()).getByRole("switch", { name: "Music" }).focus();
		press("Escape");

		expect(screen.queryByRole("group", { name: "Settings" })).toBeNull();
		expect(screen.getByRole("button", { name: "Settings" })).toHaveFocus();
		expect(sheet).toBeInTheDocument();

		press("Escape");
		expect(
			screen.queryByRole("dialog", { name: "Keyboard shortcuts" }),
		).toBeNull();
	});
});

describe("leaving a game", () => {
	it("asks to confirm Initial menu while a game is in progress", async () => {
		const { router, container } = await renderVersus(seedWhereFirst(0));

		leaveFromSettings();

		const prompt = screen.getByRole("alertdialog", {
			name: "Leave this game?",
		});
		expect(prompt).toHaveAccessibleDescription(
			"This game against the Computer will end. You can't come back to it.",
		);
		expect(screen.queryByRole("group", { name: "Settings" })).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
		fireEvent.click(
			within(prompt).getByRole("button", { name: "Keep playing" }),
		);
		expect(router.state.location.pathname).toBe("/versus");
		expect(screen.getByRole("button", { name: "Settings" })).toHaveFocus();

		leaveFromSettings();
		fireEvent.click(
			within(screen.getByRole("alertdialog")).getByRole("button", {
				name: "Leave game",
			}),
		);
		await screen.findByText("Click to Start");
		expect(router.state.location.pathname).toBe("/");
	});

	it("gives focus back to Settings when Escape keeps playing", async () => {
		await renderVersus(seedWhereFirst(0));
		leaveFromSettings();

		press("Escape");

		expect(screen.queryByRole("alertdialog")).toBeNull();
		expect(screen.getByRole("button", { name: "Settings" })).toHaveFocus();
	});

	it("asks on the browser's Back too", async () => {
		const { router } = await renderVersus(seedWhereFirst(0));

		await act(() => router.navigate(-1));

		expect(
			screen.getByRole("alertdialog", { name: "Leave this game?" }),
		).toBeInTheDocument();
	});

	it("keeps game keys and Escape for the prompt, wherever focus is", async () => {
		const { router } = await renderVersus(seedWhereFirst(0));
		leaveFromSettings();
		(document.activeElement as HTMLElement | null)?.blur();

		press("d");
		expect(currentStep()).toBe("Draw");

		press("Escape");
		expect(screen.queryByRole("alertdialog")).toBeNull();
		expect(router.state.location.pathname).toBe("/versus");
	});

	it("ignores game keys while the leave prompt is open", async () => {
		await renderVersus(seedWhereFirst(0));

		leaveFromSettings();
		press("d");

		expect(currentStep()).toBe("Draw");
	});

	it("leaves the setup page without asking", async () => {
		const { router } = await renderSetup(seedWhereFirst(0));

		leaveFromSettings();

		await screen.findByText("Click to Start");
		expect(router.state.location.pathname).toBe("/");
	});

	it("leaves the ledger without asking", async () => {
		const { router } = await renderVersus(seedWhereFirst(0));
		playToTheEnd();
		fireEvent.click(screen.getByRole("button", { name: "See the table" }));

		leaveFromSettings();

		await screen.findByText("Click to Start");
		expect(screen.queryByRole("alertdialog")).toBeNull();
		expect(router.state.location.pathname).toBe("/");
	});
});

describe("the history of Combinations", () => {
	it("opens from the edge tab and closes from its button", async () => {
		await renderVersus(seedWhereFirst(0));

		fireEvent.click(screen.getByRole("button", { name: "Open history (H)" }));

		const history = screen.getByRole("complementary", { name: "History" });
		expect(history).toHaveTextContent("No Combinations yet");
		expect(document.activeElement).toBe(
			screen.getByRole("button", { name: "Close history" }),
		);
		fireEvent.click(screen.getByRole("button", { name: "Close history" }));
		expect(screen.queryByRole("complementary")).toBeNull();
	});

	it("opens and closes with H, and closes with Esc", async () => {
		await renderVersus(seedWhereFirst(0));

		press("h");
		expect(
			screen.getByRole("complementary", { name: "History" }),
		).toBeVisible();
		press("H");
		expect(screen.queryByRole("complementary")).toBeNull();

		press("h");
		press("Escape");
		expect(screen.queryByRole("complementary")).toBeNull();
	});

	it("lists every Combination of a finished game, newest first", async () => {
		await renderVersus(seedWhereFirst(0));
		playToTheEnd();
		fireEvent.click(screen.getByRole("button", { name: "See the table" }));
		const made = (side: string) =>
			Number(
				within(screen.getByRole("group", { name: side }))
					.getByText(/Combinations?$/)
					.textContent?.match(/(\d+) Combinations?$/)?.[1],
			);

		press("h");

		const rows = within(
			screen.getByRole("complementary", { name: "History" }),
		).getAllByRole("listitem");
		expect(made("You") + made("Computer")).toBeGreaterThan(0);
		expect(rows).toHaveLength(made("You") + made("Computer"));
		const turns = rows.map((row) =>
			Number(row.textContent?.match(/^Turn (\d+)/)?.[1]),
		);
		expect(turns).toEqual([...turns].sort((a, b) => b - a));
	});
});
