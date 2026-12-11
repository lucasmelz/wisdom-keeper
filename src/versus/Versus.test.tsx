import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appRoutes } from "../app/routes";
import { defaultSettings, useSettings } from "../app/settings";
import { type Seat, createGame, defaultRules } from "../engine";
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

/** Opens `#/versus` with the game dealt from this seed. */
const renderVersus = async (seed: number, entries: string[] = ["/"]) => {
	vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
		if (array instanceof Uint32Array) array[0] = seed;
		return array;
	});
	const router = createMemoryRouter(
		appRoutes({ showUnfinishedModes: true, historic }),
		{ initialEntries: [...entries, "/versus"], initialIndex: entries.length },
	);
	const view = render(<RouterProvider router={router} />);
	// The first visit loads the table's lazy chunk, three.js included.
	await screen.findByRole("group", { name: "You" }, { timeout: 10_000 });
	// Lets React run the table's effects (its key listener) under fake timers.
	await act(() => vi.advanceTimersByTimeAsync(1));
	return { router, ...view };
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

const computerThinking = () =>
	screen.queryByText("Computer is thinking…") !== null;

const currentStep = () =>
	screen
		.queryByRole("list", { name: "Your turn" })
		?.querySelector('[aria-current="step"]')?.textContent ?? null;

const instruction = () => screen.getByTestId("instruction").textContent;

const result = () =>
	screen.queryByRole("dialog", { name: /^(You win!|You lose|Draw)$/ });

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

describe("the end of the game", () => {
	it("shows the result and the final score, then starts again", async () => {
		const { container } = await renderVersus(seedWhereFirst(0));
		playToTheEnd();

		const end = result();
		expect(end).toHaveTextContent(/You \d+ · Computer \d+/);
		expect(
			within(end as HTMLElement).getByRole("button", { name: "Play again" }),
		).toHaveFocus();
		expect(instruction()).toBe("");
		expect(await axe(container)).toHaveNoViolations();

		fireEvent.click(screen.getByRole("button", { name: "Play again" }));

		expect(result()).toBeNull();
		expect(currentStep()).toBe("Draw");
		expect(screen.getByRole("group", { name: "You" })).toHaveTextContent(
			"0 Combinations",
		);
	});

	it("leaves for the main menu without asking", async () => {
		const { router } = await renderVersus(seedWhereFirst(0));
		playToTheEnd();

		fireEvent.click(screen.getByRole("link", { name: "Main Menu" }));

		await screen.findByText("Click to Start");
		expect(router.state.location.pathname).toBe("/");
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});
});

describe("leaving a game", () => {
	it("asks to confirm while a game is in progress", async () => {
		const { router } = await renderVersus(seedWhereFirst(0));

		fireEvent.click(screen.getByRole("button", { name: "Leave" }));

		expect(
			screen.getByRole("alertdialog", { name: "Leave this game?" }),
		).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Keep playing" }));
		expect(router.state.location.pathname).toBe("/versus");

		fireEvent.click(screen.getByRole("button", { name: "Leave" }));
		fireEvent.click(
			within(screen.getByRole("alertdialog")).getByRole("button", {
				name: "Leave",
			}),
		);
		await screen.findByText("Click to Start");
		expect(router.state.location.pathname).toBe("/");
	});

	it("keeps game keys and Escape for the prompt, wherever focus is", async () => {
		const { router } = await renderVersus(seedWhereFirst(0));
		fireEvent.click(screen.getByRole("button", { name: "Leave" }));
		(document.activeElement as HTMLElement | null)?.blur();

		press("d");
		expect(currentStep()).toBe("Draw");

		press("Escape");
		expect(screen.queryByRole("alertdialog")).toBeNull();
		expect(router.state.location.pathname).toBe("/versus");
	});

	it("ignores game keys while the leave prompt is open", async () => {
		await renderVersus(seedWhereFirst(0));

		fireEvent.click(screen.getByRole("button", { name: "Leave" }));
		press("d");

		expect(currentStep()).toBe("Draw");
	});
});
