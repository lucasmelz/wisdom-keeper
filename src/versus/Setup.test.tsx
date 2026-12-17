import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { Language } from "../cards";
import { axe } from "../test/axe";
import { Setup, type VersusSettings, defaultVersusSettings } from "./Setup";

// The Versus setup page, rendered from plain props.

const setup = (
	props: {
		language?: Language;
		initial?: VersusSettings;
		onStart?: (settings: VersusSettings) => void;
	} = {},
) =>
	render(
		<MemoryRouter>
			<Setup
				language={props.language ?? "English"}
				initial={props.initial ?? defaultVersusSettings}
				onStart={props.onStart ?? (() => {})}
			/>
		</MemoryRouter>,
	);

const radios = (group: string) =>
	within(screen.getByRole("radiogroup", { name: group }))
		.getAllByRole("radio")
		.map((radio) => [
			radio.textContent,
			radio.getAttribute("aria-checked") === "true",
		]);

describe("Versus setup", () => {
	it("offers both opponents, the three difficulties, Fast opponent and the random-first note", async () => {
		const { container } = setup();

		expect(
			screen.getByRole("heading", { name: "Who will you play?" }),
		).toBeInTheDocument();
		expect(radios("Opponent")).toEqual([
			["The ComputerPlay right away, on this device", true],
			["A friend onlineSend a link; they join by opening it", false],
		]);
		expect(radios("Difficulty")).toEqual([
			["EasyLoose, friendly choices. Good for your first games.", false],
			["NormalPlays for points, with a little chance. A fair match.", true],
			["HardTakes the Cards you need and builds whole Schools.", false],
		]);
		expect(
			screen.getByRole("switch", { name: /Fast opponent/ }),
		).toHaveAttribute("aria-checked", "false");
		expect(
			screen.getByText("Who goes first is chosen at random."),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Start the game" }),
		).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Settings" })).toHaveAttribute(
			"aria-expanded",
			"false",
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("keeps Enter in the Settings menu from starting the game", () => {
		const onStart = vi.fn();
		setup({ onStart });

		fireEvent.click(screen.getByRole("button", { name: "Settings" }));
		fireEvent.keyDown(screen.getByRole("switch", { name: "Music" }), {
			key: "Enter",
		});
		fireEvent.keyDown(screen.getByRole("button", { name: "Settings" }), {
			key: "Enter",
		});

		expect(onStart).not.toHaveBeenCalled();
	});

	it("starts with the choices made", () => {
		const onStart = vi.fn();
		setup({ onStart });

		fireEvent.click(screen.getByRole("radio", { name: /Hard/ }));
		fireEvent.click(screen.getByRole("switch", { name: /Fast opponent/ }));
		fireEvent.click(screen.getByRole("button", { name: "Start the game" }));

		expect(onStart).toHaveBeenCalledWith({
			opponent: "computer",
			difficulty: "hard",
			fast: true,
		});
	});

	it("opens on the choices it is given", () => {
		setup({
			initial: { opponent: "computer", difficulty: "easy", fast: true },
		});

		expect(screen.getByRole("radio", { name: /Easy/ })).toHaveAttribute(
			"aria-checked",
			"true",
		);
		expect(
			screen.getByRole("switch", { name: /Fast opponent/ }),
		).toHaveAttribute("aria-checked", "true");
	});

	it("puts the Computer's choices away for a friend online", () => {
		const onStart = vi.fn();
		setup({ onStart });

		fireEvent.click(screen.getByRole("radio", { name: /A friend online/ }));

		expect(screen.queryByRole("radiogroup", { name: "Difficulty" })).toBeNull();
		expect(screen.queryByRole("switch")).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: "Start the game" }));
		expect(onStart).toHaveBeenCalledWith(
			expect.objectContaining({ opponent: "friend" }),
		);
	});
});

describe("Versus setup by keyboard", () => {
	it("focuses the chosen opponent, and Tab reaches every choice and the Start seal", () => {
		setup();

		expect(screen.getByRole("radio", { name: /The Computer/ })).toHaveFocus();
		const order = [
			...screen.getAllByRole("radio"),
			screen.getByRole("switch"),
			screen.getByRole("button", { name: "Start the game" }),
		];
		for (const control of order) {
			expect(control).not.toHaveAttribute("tabindex", "-1");
			expect(control).not.toBeDisabled();
		}
	});

	it("moves between the choices of a group with the arrow keys", () => {
		setup();
		const normal = screen.getByRole("radio", { name: /Normal/ });
		normal.focus();

		fireEvent.keyDown(normal, { key: "ArrowRight" });

		const hard = screen.getByRole("radio", { name: /Hard/ });
		expect(hard).toHaveFocus();
		expect(hard).toHaveAttribute("aria-checked", "true");

		fireEvent.keyDown(hard, { key: "ArrowRight" });
		expect(screen.getByRole("radio", { name: /Easy/ })).toHaveFocus();
	});

	it("starts with Enter from any choice, picking the focused one", () => {
		const onStart = vi.fn();
		setup({ onStart });
		const easy = screen.getByRole("radio", { name: /Easy/ });
		easy.focus();

		fireEvent.keyDown(easy, { key: "Enter" });

		expect(onStart).toHaveBeenCalledWith({
			opponent: "computer",
			difficulty: "easy",
			fast: false,
		});
	});

	it("starts with Enter from the Fast opponent switch without turning it", () => {
		const onStart = vi.fn();
		setup({ onStart });
		const fast = screen.getByRole("switch");
		fast.focus();

		fireEvent.keyDown(fast, { key: "Enter" });

		expect(onStart).toHaveBeenCalledWith(
			expect.objectContaining({ fast: false }),
		);
	});

	it("shows how to use the keyboard", () => {
		setup();

		expect(
			screen.getByText("Enter to start · Tab moves between choices"),
		).toBeInTheDocument();
	});
});

describe("Versus setup in other languages", () => {
	it.each([
		[
			"Portuguese",
			"Quem você vai enfrentar?",
			"O Computador",
			"Um amigo online",
			"Adversário rápido",
			"Quem começa é sorteado.",
			"Começar o jogo",
		],
		[
			"Spanish",
			"¿Contra quién vas a jugar?",
			"La Computadora",
			"Un amigo en línea",
			"Rival rápido",
			"Quién empieza se sortea.",
			"Empezar la partida",
		],
	] as const)(
		"speaks %s",
		async (language, title, computer, friend, fast, note, start) => {
			const { container } = setup({ language });

			expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
			expect(
				screen.getByRole("radio", { name: new RegExp(computer) }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("radio", { name: new RegExp(friend) }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("switch", { name: new RegExp(fast) }),
			).toBeInTheDocument();
			expect(screen.getByText(note)).toBeInTheDocument();
			expect(screen.getByRole("button", { name: start })).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();
		},
	);
});
