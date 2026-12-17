import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { useSettings } from "../app/settings";
import { axe } from "../test/axe";
import { DiscardCard } from "./DiscardCard";
import { ComputerLeavePrompt, RoomLeavePrompt } from "./LeavePrompt";
import { ScoreBar, type ScoreBarProps } from "./ScoreBar";
import { ShortcutsSheet } from "./ShortcutsSheet";

// The Versus table's HTML overlays, each rendered from plain props. The 3D
// table never starts a WebGL context in happy-dom.

const noop = () => {};

const scoreBar = (props: Partial<ScoreBarProps> = {}) =>
	render(
		<ScoreBar
			language="English"
			you={{ score: 9, combinations: 3 }}
			opponent={{ score: 6, combinations: 2, hand: 6 }}
			against={{ kind: "computer", difficulty: "normal" }}
			turn={{ kind: "yours", step: "play" }}
			onHelp={noop}
			{...props}
		/>,
		// The Settings menu's Initial menu is a router link.
		{ wrapper: MemoryRouter },
	);

describe("scoreboard bar", () => {
	it("shows both sides' scores, Combinations and the Computer's Hand", async () => {
		const { container } = scoreBar();

		const you = screen.getByRole("group", { name: "You" });
		expect(you).toHaveTextContent("9");
		expect(you).toHaveTextContent("3 Combinations");
		const computer = screen.getByRole("group", { name: "Computer" });
		expect(computer).toHaveTextContent("6");
		expect(computer).toHaveTextContent("Hand 6 · 2 Combinations");
		expect(computer).toHaveTextContent("Normal");
		expect(await axe(container)).toHaveNoViolations();
	});

	it("marks the steps done, the current step and the steps to come", async () => {
		const { container } = scoreBar({ turn: { kind: "yours", step: "play" } });

		const steps = within(screen.getByRole("list", { name: "Your turn" }))
			.getAllByRole("listitem")
			.map((step) => [
				step.textContent,
				step.getAttribute("aria-current") ?? "",
			]);
		expect(steps).toEqual([
			["✓ Draw, done", ""],
			["Play", "step"],
			["Discard", ""],
		]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("shows the Computer thinking in place of the steps on its turn", () => {
		scoreBar({ turn: { kind: "opponent" } });

		expect(screen.queryByRole("list")).not.toBeInTheDocument();
		expect(screen.getByRole("status")).toHaveTextContent(
			"Computer is thinking…",
		);
	});

	it('ends with "?" and Settings, and no Leave', () => {
		const calls: string[] = [];
		const opened: boolean[] = [];
		scoreBar({
			onHelp: () => calls.push("help"),
			onSettingsOpen: (open) => opened.push(open),
		});

		const buttons = screen.getAllByRole("button");
		expect(buttons.slice(-2).map((button) => button.textContent)).toEqual([
			"?",
			"Settings",
		]);
		expect(screen.queryByRole("button", { name: /^Leave/ })).toBeNull();
		screen.getByRole("button", { name: "Keyboard shortcuts (?)" }).click();
		fireEvent.click(screen.getByRole("button", { name: "Settings" }));

		expect(calls).toEqual(["help"]);
		expect(screen.getByRole("group", { name: "Settings" })).toBeVisible();
		expect(opened).toEqual([false, true]);
	});

	it("dims the side whose turn it isn't, and neither once the game is over", () => {
		const dimmed = () =>
			["You", "Computer"].filter((name) =>
				screen.getByRole("group", { name }).classList.contains("opacity-45"),
			);

		const { rerender } = scoreBar({ turn: { kind: "yours", step: "draw" } });
		expect(dimmed()).toEqual(["Computer"]);

		rerender(
			<ScoreBar
				language="English"
				you={{ score: 9, combinations: 3 }}
				opponent={{ score: 6, combinations: 2, hand: 6 }}
				against={{ kind: "computer", difficulty: "normal" }}
				turn={{ kind: "opponent" }}
				onHelp={noop}
			/>,
		);
		expect(dimmed()).toEqual(["You"]);

		rerender(
			<ScoreBar
				language="English"
				you={{ score: 9, combinations: 3 }}
				opponent={{ score: 6, combinations: 2, hand: 6 }}
				against={{ kind: "computer", difficulty: "normal" }}
				turn={{ kind: "over" }}
				onHelp={noop}
			/>,
		);
		expect(dimmed()).toEqual([]);
	});

	it.each([
		[
			"Portuguese",
			["Você", "Computador"],
			"Mão 6 · 2 Combinações",
			["✓ Comprar, feito", "Jogar", "Descartar"],
			"Definições",
		],
		[
			"Spanish",
			["Tú", "Computadora"],
			"Mano 6 · 2 Combinaciones",
			["✓ Robar, hecho", "Jugar", "Descartar"],
			"Ajustes",
		],
	] as const)(
		"speaks %s",
		(language, [you, computer], summary, steps, settings) => {
			scoreBar({ language });

			expect(screen.getByRole("group", { name: you })).toBeInTheDocument();
			expect(screen.getByRole("group", { name: computer })).toHaveTextContent(
				summary,
			);
			expect(
				screen.getAllByRole("listitem").map((step) => step.textContent),
			).toEqual(steps);
			expect(
				screen.getByRole("button", { name: settings }),
			).toBeInTheDocument();
		},
	);
});

describe("Discard card", () => {
	it("explains the step and discards the picked Card", async () => {
		const discarded: string[] = [];
		const { container } = render(
			<DiscardCard
				language="English"
				handSize={8}
				handLimit={7}
				picked="Zeno of Elea"
				onDiscard={() => discarded.push("discard")}
			/>,
		);

		const card = screen.getByRole("dialog", { name: "Discard 1 Card" });
		expect(card).toHaveTextContent("Step 3 of 3");
		expect(card).toHaveTextContent(
			"You hold 8 Cards and the limit is 7. Pick one from your Hand: it leaves the game for good, face up.",
		);
		expect(card).toHaveTextContent("or press Enter");
		within(card).getByRole("button", { name: "Discard Zeno of Elea" }).click();
		expect(discarded).toEqual(["discard"]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("takes focus, so Enter and the number keys go to it", () => {
		render(
			<DiscardCard
				language="English"
				handSize={8}
				handLimit={7}
				picked={null}
				onDiscard={noop}
			/>,
		);

		expect(screen.getByRole("dialog")).toHaveFocus();
	});

	it("asks for a pick before offering to discard", () => {
		render(
			<DiscardCard
				language="English"
				handSize={8}
				handLimit={7}
				picked={null}
				onDiscard={noop}
			/>,
		);

		expect(screen.queryByRole("button")).not.toBeInTheDocument();
		expect(screen.getByRole("dialog")).toHaveTextContent(
			"Drag a Card to the discard pile, tap one, or press 1–8.",
		);
	});

	it.each([
		[
			"Portuguese",
			"Descartar 1 Carta",
			"Passo 3 de 3",
			"Você tem 8 Cartas e o limite é 7. Escolha uma da sua Mão: ela sai do jogo para sempre, virada para cima.",
			"Descartar Zenão de Eleia",
			"ou pressione Enter",
		],
		[
			"Spanish",
			"Descartar 1 Carta",
			"Paso 3 de 3",
			"Tienes 8 Cartas y el límite es 7. Elige una de tu Mano: sale del juego para siempre, boca arriba.",
			"Descartar Zenón de Elea",
			"o pulsa Enter",
		],
	] as const)("speaks %s", (language, title, step, body, button, enter) => {
		render(
			<DiscardCard
				language={language}
				handSize={8}
				handLimit={7}
				picked={button.replace("Descartar ", "")}
				onDiscard={noop}
			/>,
		);

		const card = screen.getByRole("dialog", { name: title });
		expect(card).toHaveTextContent(step);
		expect(card).toHaveTextContent(body);
		expect(card).toHaveTextContent(enter);
		expect(
			within(card).getByRole("button", { name: button }),
		).toBeInTheDocument();
	});
});

describe("shortcuts sheet", () => {
	const rows = () =>
		within(screen.getByRole("list"))
			.getAllByRole("listitem")
			.map((row) => [
				within(row).getByRole("term").textContent,
				within(row).getByRole("definition").textContent,
			]);

	it("lists every shortcut, one row per key", async () => {
		const { container } = render(
			<ShortcutsSheet
				language="English"
				agoraSize={3}
				handLimit={7}
				onClose={noop}
			/>,
		);

		expect(
			screen.getByRole("dialog", { name: "Keyboard shortcuts" }),
		).toBeInTheDocument();
		expect(rows()).toEqual([
			["D", "Draw from the Deck"],
			["1–3", "Draw from the Agora"],
			["1–8", "Pick a Card in your Hand"],
			["Enter", "Play or confirm"],
			["P", "Play nothing"],
			["E", "Enlarge a Card"],
			["H", "History"],
			["← →", "The Card before or after, when enlarged"],
			["+ −", "Zoom in or out"],
			["0", "See the whole table"],
			["T", "Read the table aloud"],
			["?", "This sheet"],
			["Esc", "Close or go back"],
		]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("gives the digit keys' ranges from the rules", () => {
		render(
			<ShortcutsSheet
				language="English"
				agoraSize={2}
				handLimit={5}
				onClose={noop}
			/>,
		);

		expect(rows().slice(1, 3)).toEqual([
			["1–2", "Draw from the Agora"],
			["1–6", "Pick a Card in your Hand"],
		]);
	});

	it("closes with its Close button and with Escape, focused on opening", () => {
		const closed: string[] = [];
		render(
			<ShortcutsSheet
				language="English"
				agoraSize={3}
				handLimit={7}
				onClose={() => closed.push("x")}
			/>,
		);
		const close = screen.getByRole("button", { name: "Close" });
		expect(close).toHaveFocus();

		close.click();
		fireEvent.keyDown(close, { key: "Escape" });

		expect(closed).toEqual(["x", "x"]);
	});

	it("hands focus back on closing", () => {
		const opener = document.createElement("button");
		document.body.append(opener);
		opener.focus();
		const { unmount } = render(
			<ShortcutsSheet
				language="English"
				agoraSize={3}
				handLimit={7}
				onClose={noop}
			/>,
		);

		unmount();

		expect(opener).toHaveFocus();
		opener.remove();
	});

	it.each([
		["Portuguese", "Atalhos de teclado", ["D", "Comprar do Baralho"], "Fechar"],
		["Spanish", "Atajos de teclado", ["D", "Robar del Mazo"], "Cerrar"],
	] as const)("speaks %s", (language, title, firstRow, close) => {
		render(
			<ShortcutsSheet
				language={language}
				agoraSize={3}
				handLimit={7}
				onClose={noop}
			/>,
		);

		expect(screen.getByRole("dialog", { name: title })).toBeInTheDocument();
		expect(rows()[0]).toEqual(firstRow);
		expect(screen.getByRole("button", { name: close })).toBeInTheDocument();
	});
});

describe("leave prompt", () => {
	it.each([
		[
			"the Computer",
			ComputerLeavePrompt,
			"This game against the Computer will end. You can't come back to it.",
		],
		[
			"a Room",
			RoomLeavePrompt,
			"Your opponent will be told that you left, and the game will end.",
		],
	] as const)(
		"asks to leave a game against %s, with Keep playing focused",
		async (_against, Prompt, body) => {
			useSettings.setState({ language: "English" });
			const calls: string[] = [];
			const { container } = render(
				<Prompt
					onLeave={() => calls.push("leave")}
					onStay={() => calls.push("stay")}
				/>,
			);

			const prompt = screen.getByRole("alertdialog", {
				name: "Leave this game?",
			});
			expect(prompt).toHaveAccessibleDescription(body);
			expect(
				within(prompt)
					.getAllByRole("button")
					.map((button) => button.textContent),
			).toEqual(["Leave game", "Keep playing"]);
			expect(
				within(prompt).getByRole("button", { name: "Keep playing" }),
			).toHaveFocus();
			expect(await axe(container)).toHaveNoViolations();

			fireEvent.keyDown(prompt, { key: "Escape" });
			within(prompt).getByRole("button", { name: "Leave game" }).click();
			expect(calls).toEqual(["stay", "leave"]);
		},
	);

	it.each([
		[
			"Portuguese",
			"Sair deste jogo?",
			"Este jogo contra o Computador vai terminar. Não poderás voltar a ele.",
			"O teu adversário será avisado de que saíste e o jogo vai terminar.",
			"Sair do jogo",
			"Continuar a jogar",
		],
		[
			"Spanish",
			"¿Salir de esta partida?",
			"Esta partida contra la Computadora terminará. No podrás volver a ella.",
			"Se avisará a tu rival de que te has ido y la partida terminará.",
			"Salir de la partida",
			"Seguir jugando",
		],
	] as const)(
		"speaks %s",
		async (language, title, computer, room, leave, stay) => {
			useSettings.setState({ language });
			const { container, unmount } = render(
				<ComputerLeavePrompt onLeave={noop} onStay={noop} />,
			);

			let prompt = screen.getByRole("alertdialog", { name: title });
			expect(prompt).toHaveAccessibleDescription(computer);
			expect(within(prompt).getByRole("button", { name: stay })).toHaveFocus();
			expect(
				within(prompt).getByRole("button", { name: leave }),
			).toBeInTheDocument();
			expect(await axe(container)).toHaveNoViolations();
			unmount();

			render(<RoomLeavePrompt onLeave={noop} onStay={noop} />);
			prompt = screen.getByRole("alertdialog", { name: title });
			expect(prompt).toHaveAccessibleDescription(room);
		},
	);
});
