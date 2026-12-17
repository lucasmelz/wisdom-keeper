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
import { defaultSettings, useSettings } from "../app/settings";
import { axe } from "../test/axe";
import { SettingsMenu } from "./SettingsMenu";

// The Settings menu at the top right of the Gallery, the Versus setup and the
// Room's waiting page, rendered on a page of its own.

const Page = () => {
	const language = useSettings((settings) => settings.language);
	return (
		<div>
			<p>Outside the menu</p>
			<button type="button">Elsewhere</button>
			<SettingsMenu language={language} />
		</div>
	);
};

const renderMenu = () => {
	const router = createMemoryRouter(
		[
			{ path: "/", element: <h1>Start menu</h1> },
			{ path: "/gallery", element: <Page /> },
		],
		{ initialEntries: ["/", "/gallery"], initialIndex: 1 },
	);
	const view = render(<RouterProvider router={router} />);
	return { router, ...view };
};

const settingsButton = (name = "Settings") =>
	screen.getByRole("button", { name });
const panel = (name = "Settings") => screen.getByRole("group", { name });
const open = (name = "Settings") => {
	fireEvent.click(settingsButton(name));
	return panel(name);
};

/** Has the OS ask for reduced motion, or not. */
const osReducesMotion = (matches: boolean) =>
	vi.stubGlobal(
		"matchMedia",
		(query: string) =>
			({
				matches: query === "(prefers-reduced-motion: reduce)" && matches,
				media: query,
				addEventListener: () => {},
				removeEventListener: () => {},
			}) as unknown as MediaQueryList,
	);

beforeEach(() => {
	localStorage.clear();
	useSettings.setState(defaultSettings);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("Settings menu", () => {
	it("is a closed button that controls its panel", async () => {
		const { container } = renderMenu();

		const button = settingsButton();
		expect(button).toHaveAttribute("aria-haspopup", "true");
		expect(button).toHaveAttribute("aria-expanded", "false");
		expect(screen.queryByRole("group", { name: "Settings" })).toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("opens a group of Initial menu, Language and three switches", async () => {
		const { container } = renderMenu();

		const group = open();

		expect(settingsButton()).toHaveAttribute("aria-expanded", "true");
		expect(settingsButton()).toHaveAttribute("aria-controls", group.id);
		expect(
			[...group.querySelectorAll("a, select, [role=switch]")].map(
				(control) => control.textContent,
			),
		).toEqual([
			"Initial menu",
			"EnglishEspañolPortuguês",
			"Sound effects",
			"Music",
			"Reduce motion",
		]);
		expect(
			within(group).getByRole("link", { name: "Initial menu" }),
		).toHaveAttribute("href", "/");
		expect(
			within(group).getByRole("combobox", { name: "Language" }),
		).toHaveValue("English");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("starts with sounds and music on, and switches them and stays open", () => {
		osReducesMotion(false);
		renderMenu();
		const group = open();

		const sounds = within(group).getByRole("switch", { name: "Sound effects" });
		const music = within(group).getByRole("switch", { name: "Music" });
		const motion = within(group).getByRole("switch", { name: "Reduce motion" });
		expect(sounds).toBeChecked();
		expect(music).toBeChecked();
		expect(motion).not.toBeChecked();

		fireEvent.click(sounds);
		fireEvent.click(music);
		fireEvent.click(motion);

		expect(sounds).not.toBeChecked();
		expect(music).not.toBeChecked();
		expect(motion).toBeChecked();
		expect(useSettings.getState()).toMatchObject({
			soundEffects: false,
			music: false,
			reduceMotion: true,
		});
		expect(panel()).toBeVisible();
	});

	it("follows the OS for Reduce motion until the player switches it", () => {
		osReducesMotion(true);
		renderMenu();
		const motion = within(open()).getByRole("switch", {
			name: "Reduce motion",
		});
		expect(motion).toBeChecked();

		fireEvent.click(motion);

		expect(motion).not.toBeChecked();
		expect(useSettings.getState().reduceMotion).toBe(false);
	});

	it("changes the language at once and stays open", () => {
		renderMenu();
		const group = open();

		fireEvent.change(
			within(group).getByRole("combobox", { name: "Language" }),
			{
				target: { value: "Portuguese" },
			},
		);

		expect(useSettings.getState().language).toBe("Portuguese");
		const portuguese = panel("Definições");
		expect(settingsButton("Definições")).toHaveAttribute(
			"aria-expanded",
			"true",
		);
		expect(
			within(portuguese).getByRole("link", { name: "Menu inicial" }),
		).toBeInTheDocument();
		expect(
			within(portuguese).getByRole("combobox", { name: "Idioma" }),
		).toHaveValue("Portuguese");
		expect(
			within(portuguese).getByRole("switch", { name: "Efeitos sonoros" }),
		).toBeInTheDocument();
	});

	it.each([
		["Spanish", "Ajustes", "Menú inicial", "Idioma", "Efectos de sonido"],
		["Portuguese", "Definições", "Menu inicial", "Idioma", "Efeitos sonoros"],
	] as const)(
		"speaks %s",
		(language, settings, initialMenu, languageLabel, soundEffects) => {
			useSettings.setState({ language });
			renderMenu();
			const group = open(settings);

			expect(
				within(group).getByRole("link", { name: initialMenu }),
			).toBeInTheDocument();
			expect(
				within(group).getByRole("combobox", { name: languageLabel }),
			).toBeInTheDocument();
			expect(
				within(group).getByRole("switch", { name: soundEffects }),
			).toBeInTheDocument();
		},
	);

	it("closes on Escape and gives focus back to the button", () => {
		renderMenu();
		const group = open();
		within(group).getByRole("switch", { name: "Music" }).focus();

		fireEvent.keyDown(document.activeElement ?? document.body, {
			key: "Escape",
		});

		expect(screen.queryByRole("group", { name: "Settings" })).toBeNull();
		expect(settingsButton()).toHaveAttribute("aria-expanded", "false");
		expect(settingsButton()).toHaveFocus();
	});

	it("closes on a click outside and gives focus back to the button", async () => {
		renderMenu();
		const group = open();

		fireEvent.pointerDown(group);
		expect(panel()).toBeVisible();

		fireEvent.pointerDown(screen.getByText("Outside the menu"));

		expect(screen.queryByRole("group", { name: "Settings" })).toBeNull();
		await waitFor(() => expect(settingsButton()).toHaveFocus());
	});

	it("leaves focus on another control a click outside lands on", async () => {
		renderMenu();
		open();
		const other = screen.getByRole("button", { name: "Elsewhere" });

		fireEvent.pointerDown(other);
		other.focus();

		expect(screen.queryByRole("group", { name: "Settings" })).toBeNull();
		await new Promise((resolve) => setTimeout(resolve));
		expect(other).toHaveFocus();
	});

	it("keeps the Escape that closes it from the rest of the page", () => {
		const heard = vi.fn();
		window.addEventListener("keydown", heard);
		renderMenu();
		within(open()).getByRole("switch", { name: "Music" }).focus();

		fireEvent.keyDown(document.activeElement ?? document.body, {
			key: "Escape",
		});
		window.removeEventListener("keydown", heard);

		expect(screen.queryByRole("group", { name: "Settings" })).toBeNull();
		expect(heard).not.toHaveBeenCalled();
	});

	it("closes when focus moves elsewhere", () => {
		renderMenu();
		open();

		act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());

		expect(screen.queryByRole("group", { name: "Settings" })).toBeNull();
	});

	it("closes when its button is clicked again", () => {
		renderMenu();
		open();

		fireEvent.click(settingsButton());

		expect(screen.queryByRole("group", { name: "Settings" })).toBeNull();
	});

	it("leads to the start menu with Initial menu", () => {
		const { router } = renderMenu();

		fireEvent.click(within(open()).getByRole("link", { name: "Initial menu" }));

		expect(router.state.location.pathname).toBe("/");
	});
});
