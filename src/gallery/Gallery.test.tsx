import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRoutes } from "../app/routes";
import { defaultSettings, useSettings } from "../app/settings";
import { cardTexts } from "../cards";
import { offlineRoomNetwork } from "../online/fakeRoomNetwork";
import { axe } from "../test/axe";
import { studyOrder } from "./study";

// The Gallery through the app's routes. The 3D scenes never start a WebGL
// context in happy-dom, so these tests cover the HTML: grid buttons, the
// inspector's controls and the sidebar.

const historic = async () => ({ Component: () => <h1>Historic</h1> });

const renderGallery = (path = "/gallery", entries: string[] = []) => {
	const router = createMemoryRouter(
		appRoutes({
			showUnfinishedModes: true,
			historic,
			roomNetwork: offlineRoomNetwork,
		}),
		{ initialEntries: [...entries, path] },
	);
	const view = render(<RouterProvider router={router} />);
	return { router, ...view };
};

const grid = async () =>
	screen.findByRole("main", { name: "Every Card, in study order" });

/** The grid's Card buttons, in the order they're shown. */
const cardButtons = async () => within(await grid()).getAllByRole("button");

const typeFilter = () => screen.getByRole("group", { name: "Card type" });
const schoolFilter = () => screen.getByRole("group", { name: "Schools" });
const pick = (group: HTMLElement, name: RegExp | string) =>
	fireEvent.click(within(group).getByRole("button", { name }));
const next = () => screen.getByRole("button", { name: /^Next: / });
const previous = () => screen.getByRole("button", { name: /^Previous: / });

const inspector = (name: string) => screen.getByRole("dialog", { name });

/** The inspected Card in 3D, named for the side it shows. */
const cardView = () => screen.getByRole("img", { name: /of the Card/ });
const showing = (side: "front" | "back") =>
	new RegExp(
		`: ${side} of the Card\\. Drag or use the arrow keys to turn it\\.$`,
	);
const tap = () => {
	fireEvent.pointerDown(cardView(), { pointerId: 1, clientX: 100 });
	fireEvent.pointerUp(cardView(), { pointerId: 1, clientX: 100 });
};

/** Resizes happy-dom's window, which also answers width media queries. */
const setWindowWidth = (width: number) =>
	(
		window as unknown as {
			happyDOM: { setInnerWidth: (width: number) => void };
		}
	).happyDOM.setInnerWidth(width);

const back = (router: ReturnType<typeof renderGallery>["router"]) =>
	act(() => router.navigate(-1));

beforeEach(() => {
	localStorage.clear();
	useSettings.setState(defaultSettings);
});

describe("Gallery grid", () => {
	it("shows every Card in study order as a button, in School chapters", async () => {
		renderGallery();

		const buttons = await cardButtons();

		expect(buttons).toHaveLength(studyOrder.length);
		buttons.forEach((button, index) => {
			const id = studyOrder[index] ?? "";
			expect(button).toHaveAccessibleName(cardTexts.English[id]?.name);
		});
		expect(buttons[1]).toHaveAccessibleDescription(
			"Philosopher · born c. 624 BC",
		);
		expect(
			within(await grid())
				.getAllByRole("heading", { level: 2 })
				.map((heading) => heading.textContent),
		).toEqual([
			"Ionian School",
			"Pythagorean School",
			"Heraclitean School",
			"Eleatic School",
			"Pluralist School",
			"Socratic School",
			"Platonic School",
			"Peripatetic School",
		]);
	});

	it("filters by Card type and School together, dropping empty chapters", async () => {
		renderGallery();
		await grid();

		pick(typeFilter(), /^Philosophers/);
		pick(schoolFilter(), "Eleatic School");

		const buttons = await cardButtons();
		expect(buttons.map((button) => button.textContent)).toEqual([
			expect.stringMatching(/^Parmenides/),
			expect.stringMatching(/^Zeno/),
			expect.stringMatching(/^Melissus/),
		]);
		expect(
			within(await grid()).getAllByRole("heading", { level: 2 }),
		).toHaveLength(1);
		expect(
			within(typeFilter()).getByRole("button", { name: /^Philosophers/ }),
		).toHaveAttribute("aria-pressed", "true");
		expect(
			within(schoolFilter()).getByRole("button", { name: "Eleatic School" }),
		).toHaveAttribute("aria-pressed", "true");
		expect(screen.getByText("3 Cards · study order")).toBeInTheDocument();

		pick(schoolFilter(), "All Schools");
		expect(await cardButtons()).toHaveLength(20);
	});

	it("opens a Card in the inspector, with its own link", async () => {
		const { router } = renderGallery();

		fireEvent.click(
			within(await grid()).getByRole("button", { name: "Plato" }),
		);

		expect(router.state.location.pathname).toBe("/gallery/plato");
		const dialog = inspector("Plato");
		expect(dialog).toHaveFocus();
		expect(
			within(dialog).getByRole("region", { name: "Plato" }),
		).toHaveTextContent("born c. 428 BC");
	});

	it("lights the inspector in the inspected Card's School colour", async () => {
		const { router } = renderGallery("/gallery/plato");
		const glow = (name: string) =>
			inspector(name).style.getPropertyValue("--card-glow");

		await screen.findByRole("dialog", { name: "Plato" });
		expect(glow("Plato")).toBe("#a33a2c");

		await act(() => router.navigate("/gallery/thales"));
		expect(glow("Thales of Miletus")).toBe("#2f6a22");
	});

	it("leads back to the start menu from its Settings menu", async () => {
		const { router } = renderGallery("/gallery", ["/"]);
		await grid();

		fireEvent.click(screen.getByRole("button", { name: "Settings" }));
		fireEvent.click(screen.getByRole("link", { name: "Initial menu" }));

		expect(router.state.location.pathname).toBe("/");
	});
});

describe("Gallery inspector", () => {
	it("opens a Card straight from its link, and Back closes the inspector", async () => {
		const { router } = renderGallery("/gallery/plato");

		await screen.findByRole("dialog", { name: "Plato" });
		await back(router);

		expect(router.state.location.pathname).toBe("/gallery");
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		expect(await grid()).toBeInTheDocument();
	});

	it("closes with Back after opening a Card from the grid", async () => {
		const { router } = renderGallery();
		fireEvent.click(
			within(await grid()).getByRole("button", { name: "Plato" }),
		);

		await back(router);

		expect(router.state.location.pathname).toBe("/gallery");
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it.each([
		[
			"the Close button",
			() => fireEvent.click(screen.getByRole("button", { name: "Close" })),
		],
		[
			"Escape",
			() =>
				fireEvent.keyDown(document.activeElement ?? document.body, {
					key: "Escape",
				}),
		],
	])(
		"closes with %s and returns focus to the Card's grid button",
		async (_, close) => {
			const { router } = renderGallery();
			fireEvent.click(
				within(await grid()).getByRole("button", { name: "Plato" }),
			);

			close();

			expect(router.state.location.pathname).toBe("/gallery");
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			expect(
				within(await grid()).getByRole("button", { name: "Plato" }),
			).toHaveFocus();
		},
	);

	it("steps through the Cards in study order with Prev and Next", async () => {
		const { router } = renderGallery("/gallery/plato");
		await screen.findByRole("dialog", { name: "Plato" });

		fireEvent.click(next());
		expect(router.state.location.pathname).toBe("/gallery/speusippus");
		expect(inspector("Speusippus")).toBeInTheDocument();

		fireEvent.click(previous());
		fireEvent.click(previous());
		expect(inspector("Platonic School")).toBeInTheDocument();

		await back(router);
		expect(router.state.location.pathname).toBe("/gallery");
	});

	it("steps with the arrow keys, wrapping round the ends", async () => {
		renderGallery("/gallery/ionian-school");
		await screen.findByRole("dialog", { name: "Ionian School" });

		fireEvent.keyDown(document.body, { key: "ArrowLeft" });
		expect(inspector("Categories of Being")).toBeInTheDocument();

		fireEvent.keyDown(document.body, { key: "ArrowRight" });
		expect(inspector("Ionian School")).toBeInTheDocument();
	});

	it("has no Flip button, and F and Space leave the Card as it is", async () => {
		renderGallery("/gallery/plato");
		await screen.findByRole("dialog", { name: "Plato" });

		fireEvent.keyDown(document.body, { key: "f" });
		fireEvent.keyDown(inspector("Plato"), { key: " " });

		expect(
			screen.queryByRole("button", { name: "Flip" }),
		).not.toBeInTheDocument();
		expect(cardView()).toHaveAccessibleName(showing("front"));
	});

	it("shows each new Card face up", async () => {
		renderGallery("/gallery/plato");
		await screen.findByRole("dialog", { name: "Plato" });
		tap();
		expect(cardView()).toHaveAccessibleName(showing("back"));

		fireEvent.click(next());

		expect(cardView()).toHaveAccessibleName(showing("front"));
	});

	it("follows a Combination to the other Card, and Back still closes the inspector", async () => {
		const { router } = renderGallery("/gallery/plato");
		await screen.findByRole("dialog", { name: "Plato" });

		const link = screen.getByRole("link", { name: /^Theory of Forms,/ });
		link.focus();
		fireEvent.click(link);
		expect(inspector("Theory of Forms")).toHaveFocus();

		await back(router);
		expect(router.state.location.pathname).toBe("/gallery");
	});

	describe("turning the Card", () => {
		const drag = (fromX: number, toX: number) => {
			fireEvent.pointerDown(cardView(), { pointerId: 1, clientX: fromX });
			fireEvent.pointerMove(cardView(), { pointerId: 1, clientX: toX });
			fireEvent.pointerUp(cardView(), { pointerId: 1, clientX: toX });
		};

		it("flips on a tap", async () => {
			renderGallery("/gallery/plato");
			await screen.findByRole("dialog", { name: "Plato" });

			tap();
			expect(cardView()).toHaveAccessibleName(showing("back"));

			tap();
			expect(cardView()).toHaveAccessibleName(showing("front"));
		});

		it("settles a drag on the nearest face", async () => {
			renderGallery("/gallery/plato");
			await screen.findByRole("dialog", { name: "Plato" });

			// Under a quarter turn: back to the front.
			drag(100, 200);
			expect(cardView()).toHaveAccessibleName(showing("front"));

			// Past a quarter turn: over onto the back.
			drag(100, 300);
			expect(cardView()).toHaveAccessibleName(showing("back"));
		});

		it("turns with the arrow keys while the Card has focus, without stepping", async () => {
			const { router } = renderGallery("/gallery/plato");
			await screen.findByRole("dialog", { name: "Plato" });
			cardView().focus();

			for (let turn = 0; turn < 4; turn++) {
				fireEvent.keyDown(cardView(), { key: "ArrowRight" });
			}
			expect(cardView()).toHaveAccessibleName(showing("back"));

			fireEvent.keyDown(cardView(), { key: "ArrowLeft" });
			fireEvent.keyDown(cardView(), { key: "ArrowLeft" });
			fireEvent.keyDown(cardView(), { key: "ArrowLeft" });
			expect(cardView()).toHaveAccessibleName(showing("front"));
			expect(router.state.location.pathname).toBe("/gallery/plato");
		});
	});

	describe("with filters", () => {
		const openFromGrid = async (name: string) =>
			fireEvent.click(within(await grid()).getByRole("button", { name }));

		it("steps through only the Cards the filters show, and says where it is", async () => {
			const { router } = renderGallery();
			await grid();
			pick(typeFilter(), /^Philosophers/);
			await openFromGrid("Plato");

			const strip = screen.getByRole("navigation", {
				name: "Browse: Philosophers",
			});
			expect(strip).toHaveTextContent("Philosophers · 15 of 20");
			expect(next()).toHaveAccessibleName("Next: Speusippus");
			expect(previous()).toHaveAccessibleName("Previous: Socrates");

			fireEvent.click(previous());
			expect(router.state.location.pathname).toBe("/gallery/socrates");
			expect(strip).toHaveTextContent("Philosophers · 14 of 20");
		});

		it("shows every Card it steps through on the strip, and jumps to one", async () => {
			const { router } = renderGallery();
			await grid();
			pick(typeFilter(), /^Philosophers/);
			await openFromGrid("Plato");

			const strip = screen.getByRole("navigation", {
				name: "Browse: Philosophers",
			});
			const links = within(strip).getAllByRole("link");
			expect(links).toHaveLength(20);
			expect(
				within(strip).getByRole("link", { name: "Plato" }),
			).toHaveAttribute("aria-current", "true");

			fireEvent.click(
				within(strip).getByRole("link", { name: "Zeno of Elea" }),
			);
			expect(inspector("Zeno of Elea")).toBeInTheDocument();
			await back(router);
			expect(router.state.location.pathname).toBe("/gallery");
		});

		it("clears the filters to follow a Combination to a Card they hide", async () => {
			renderGallery();
			await grid();
			pick(typeFilter(), /^Philosophers/);
			await openFromGrid("Plato");

			fireEvent.click(screen.getByRole("link", { name: /^Theory of Forms,/ }));

			expect(inspector("Theory of Forms")).toBeInTheDocument();
			expect(
				screen.getByRole("navigation", { name: "Browse: All" }),
			).toHaveTextContent(/All · \d+ of 49/);
			expect(
				within(typeFilter()).getByRole("button", {
					name: /^All/,
					hidden: true,
				}),
			).toHaveAttribute("aria-pressed", "true");
		});
	});

	it("copies the Card's link", async () => {
		const writeText = vi.fn(async () => {});
		Object.defineProperty(navigator, "clipboard", {
			value: { writeText },
			configurable: true,
		});
		renderGallery("/gallery/plato");
		await screen.findByRole("dialog", { name: "Plato" });

		fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

		expect(writeText).toHaveBeenCalledWith(
			expect.stringMatching(/\/gallery\/plato$/),
		);
		expect(await screen.findByRole("status")).toHaveTextContent("Link copied");
	});

	describe("on a phone", () => {
		beforeEach(() => {
			setWindowWidth(390);
			return () => setWindowWidth(1024);
		});

		it("has a round Close button, Previous and Next, and the Card's story below", async () => {
			const { router } = renderGallery("/gallery/plato");
			const dialog = await screen.findByRole("dialog", { name: "Plato" });

			expect(dialog).toHaveTextContent("All · 36 of 49");
			expect(
				within(dialog).getByRole("region", { name: "Plato" }),
			).toHaveTextContent("born c. 428 BC");
			expect(
				within(dialog).getByRole("link", { name: /^Theory of Forms,/ }),
			).toBeInTheDocument();
			expect(within(dialog).queryByRole("navigation")).not.toBeInTheDocument();

			fireEvent.click(next());
			expect(router.state.location.pathname).toBe("/gallery/speusippus");

			fireEvent.click(screen.getByRole("button", { name: "Close" }));
			expect(router.state.location.pathname).toBe("/gallery");
		});

		it("shares the Card's link, or copies it where there's no share sheet", async () => {
			const writeText = vi.fn(async () => {});
			Object.defineProperty(navigator, "clipboard", {
				value: { writeText },
				configurable: true,
			});
			renderGallery("/gallery/plato");
			await screen.findByRole("dialog", { name: "Plato" });

			fireEvent.click(
				screen.getByRole("button", { name: "Share a link to this Card" }),
			);

			expect(writeText).toHaveBeenCalledWith(
				expect.stringMatching(/\/gallery\/plato$/),
			);
		});
	});

	it("shows the grid when the link names no Card", async () => {
		const { router } = renderGallery("/gallery/no-such-card");

		expect(await grid()).toBeInTheDocument();
		expect(router.state.location.pathname).toBe("/gallery");
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it.each([
		["English", "Gallery", "Plato", "Plato: front of the Card", "Next: "],
		["Portuguese", "Galeria", "Platão", "Platão: frente da Carta", "Próxima: "],
		[
			"Spanish",
			"Galería",
			"Platón",
			"Platón: anverso de la Carta",
			"Siguiente: ",
		],
	] as const)(
		"is written in %s and has no serious accessibility violations",
		async (language, gallery, plato, cardFront, next) => {
			useSettings.setState({ language });
			const { container } = renderGallery("/gallery/plato");

			const dialog = await screen.findByRole("dialog", { name: plato });
			expect(
				screen.getByRole("heading", {
					name: new RegExp(gallery),
					hidden: true,
				}),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("img", { name: new RegExp(`^${cardFront}`) }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("button", { name: new RegExp(`^${next}`) }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();
		},
	);
});
