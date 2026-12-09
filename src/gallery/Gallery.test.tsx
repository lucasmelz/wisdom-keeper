import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { appRoutes } from "../app/routes";
import { defaultSettings, useSettings } from "../app/settings";
import { cardTexts } from "../cards";
import { axe } from "../test/axe";
import { studyOrder } from "./study";

// The Gallery through the app's routes. The 3D scenes never start a WebGL
// context in happy-dom, so these tests cover the HTML: grid buttons, the
// inspector's controls and the sidebar.

const historic = async () => ({ Component: () => <h1>Historic</h1> });

const renderGallery = (path = "/gallery", entries: string[] = []) => {
	const router = createMemoryRouter(
		appRoutes({ showUnfinishedModes: true, historic }),
		{ initialEntries: [...entries, path] },
	);
	const view = render(<RouterProvider router={router} />);
	return { router, ...view };
};

const grid = async () =>
	screen.findByRole("list", { name: "Every Card, in study order" });

const inspector = (name: string) => screen.getByRole("dialog", { name });

const back = (router: ReturnType<typeof renderGallery>["router"]) =>
	act(() => router.navigate(-1));

beforeEach(() => {
	localStorage.clear();
	useSettings.setState(defaultSettings);
});

describe("Gallery grid", () => {
	it("shows every Card in study order as a button", async () => {
		renderGallery();

		const buttons = within(await grid()).getAllByRole("button");

		expect(buttons.map((button) => button.textContent)).toEqual(
			studyOrder.map((id) => cardTexts.English[id]?.name),
		);
		expect(buttons[0]).toHaveTextContent("Ionian School");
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

	it("leads back to the main menu", async () => {
		const { router } = renderGallery("/gallery", ["/"]);
		await grid();

		fireEvent.click(screen.getByRole("link", { name: "Main Menu" }));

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

		fireEvent.click(screen.getByRole("button", { name: "Next" }));
		expect(router.state.location.pathname).toBe("/gallery/speusippus");
		expect(inspector("Speusippus")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Previous" }));
		fireEvent.click(screen.getByRole("button", { name: "Previous" }));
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

	it("flips the Card with the Flip button, F and Space", async () => {
		renderGallery("/gallery/plato");
		await screen.findByRole("dialog", { name: "Plato" });
		const flip = screen.getByRole("button", { name: "Flip" });
		expect(flip).toHaveAttribute("aria-pressed", "false");

		fireEvent.click(flip);
		expect(flip).toHaveAttribute("aria-pressed", "true");

		fireEvent.keyDown(document.body, { key: "f" });
		expect(flip).toHaveAttribute("aria-pressed", "false");

		fireEvent.keyDown(inspector("Plato"), { key: " " });
		expect(flip).toHaveAttribute("aria-pressed", "true");
	});

	it("leaves Space to a focused button instead of flipping", async () => {
		renderGallery("/gallery/plato");
		await screen.findByRole("dialog", { name: "Plato" });
		const next = screen.getByRole("button", { name: "Next" });

		fireEvent.keyDown(next, { key: " " });

		expect(screen.getByRole("button", { name: "Flip" })).toHaveAttribute(
			"aria-pressed",
			"false",
		);
	});

	it("shows each new Card face up", async () => {
		renderGallery("/gallery/plato");
		await screen.findByRole("dialog", { name: "Plato" });
		fireEvent.click(screen.getByRole("button", { name: "Flip" }));

		fireEvent.click(screen.getByRole("button", { name: "Next" }));

		expect(screen.getByRole("button", { name: "Flip" })).toHaveAttribute(
			"aria-pressed",
			"false",
		);
	});

	it("follows a Combination to the other Card, and Back still closes the inspector", async () => {
		const { router } = renderGallery("/gallery/plato");
		await screen.findByRole("dialog", { name: "Plato" });

		const link = screen.getByRole("link", { name: /^Theory of Forms/ });
		link.focus();
		fireEvent.click(link);
		expect(inspector("Theory of Forms")).toHaveFocus();

		await back(router);
		expect(router.state.location.pathname).toBe("/gallery");
	});

	describe("turning the Card", () => {
		const cardView = () =>
			screen.getByRole("img", { name: /drag or press the arrow keys/ });
		const flip = () => screen.getByRole("button", { name: "Flip" });
		const drag = (fromX: number, toX: number) => {
			fireEvent.pointerDown(cardView(), { pointerId: 1, clientX: fromX });
			fireEvent.pointerMove(cardView(), { pointerId: 1, clientX: toX });
			fireEvent.pointerUp(cardView(), { pointerId: 1, clientX: toX });
		};

		it("flips on a tap", async () => {
			renderGallery("/gallery/plato");
			await screen.findByRole("dialog", { name: "Plato" });

			fireEvent.pointerDown(cardView(), { pointerId: 1, clientX: 100 });
			fireEvent.pointerUp(cardView(), { pointerId: 1, clientX: 100 });

			expect(flip()).toHaveAttribute("aria-pressed", "true");
		});

		it("settles a drag on the nearest face", async () => {
			renderGallery("/gallery/plato");
			await screen.findByRole("dialog", { name: "Plato" });

			// Under a quarter turn: back to the front.
			drag(100, 200);
			expect(flip()).toHaveAttribute("aria-pressed", "false");

			// Past a quarter turn: over onto the back.
			drag(100, 300);
			expect(flip()).toHaveAttribute("aria-pressed", "true");
		});

		it("turns with the arrow keys while the Card has focus, without stepping", async () => {
			const { router } = renderGallery("/gallery/plato");
			await screen.findByRole("dialog", { name: "Plato" });
			cardView().focus();

			for (let turn = 0; turn < 4; turn++) {
				fireEvent.keyDown(cardView(), { key: "ArrowRight" });
			}
			expect(flip()).toHaveAttribute("aria-pressed", "true");

			fireEvent.keyDown(cardView(), { key: "ArrowLeft" });
			fireEvent.keyDown(cardView(), { key: "ArrowLeft" });
			fireEvent.keyDown(cardView(), { key: "ArrowLeft" });
			expect(flip()).toHaveAttribute("aria-pressed", "false");
			expect(router.state.location.pathname).toBe("/gallery/plato");
		});
	});

	it("shows the grid when the link names no Card", async () => {
		const { router } = renderGallery("/gallery/no-such-card");

		expect(await grid()).toBeInTheDocument();
		expect(router.state.location.pathname).toBe("/gallery");
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it.each([
		["English", "Gallery", "Plato", "Flip", "Next"],
		["Portuguese", "Galeria", "Platão", "Virar", "Próxima"],
		["Spanish", "Galería", "Platón", "Voltear", "Siguiente"],
	] as const)(
		"is written in %s and has no serious accessibility violations",
		async (language, gallery, plato, flip, next) => {
			useSettings.setState({ language });
			const { container } = renderGallery("/gallery/plato");

			const dialog = await screen.findByRole("dialog", { name: plato });
			expect(
				screen.getByRole("heading", { name: gallery, hidden: true }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("button", { name: flip }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("button", { name: next }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();
		},
	);
});
