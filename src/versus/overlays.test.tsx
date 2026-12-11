import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { useSettings } from "../app/settings";
import type { Language } from "../cards";
import type { GameResult, ScoredCombination, SideResult } from "../engine";
import { axe } from "../test/axe";
import { DiscardCard } from "./DiscardCard";
import { GameOverCard } from "./GameOverCard";
import { LeavePrompt } from "./LeavePrompt";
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
			difficulty="normal"
			turn={{ kind: "yours", step: "play" }}
			onHelp={noop}
			onLeave={noop}
			{...props}
		/>,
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
		scoreBar({ turn: { kind: "computer" } });

		expect(screen.queryByRole("list")).not.toBeInTheDocument();
		expect(screen.getByRole("status")).toHaveTextContent(
			"Computer is thinking…",
		);
	});

	it("opens the shortcuts and leaves the game from its buttons", () => {
		const calls: string[] = [];
		scoreBar({
			onHelp: () => calls.push("help"),
			onLeave: () => calls.push("leave"),
		});

		screen.getByRole("button", { name: "Keyboard shortcuts (?)" }).click();
		screen.getByRole("button", { name: "Leave" }).click();

		expect(calls).toEqual(["help", "leave"]);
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
				difficulty="normal"
				turn={{ kind: "computer" }}
				onHelp={noop}
				onLeave={noop}
			/>,
		);
		expect(dimmed()).toEqual(["You"]);

		rerender(
			<ScoreBar
				language="English"
				you={{ score: 9, combinations: 3 }}
				opponent={{ score: 6, combinations: 2, hand: 6 }}
				difficulty="normal"
				turn={{ kind: "over" }}
				onHelp={noop}
				onLeave={noop}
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
			"Sair",
		],
		[
			"Spanish",
			["Tú", "Computadora"],
			"Mano 6 · 2 Combinaciones",
			["✓ Robar, hecho", "Jugar", "Descartar"],
			"Salir",
		],
	] as const)(
		"speaks %s",
		(language, [you, computer], summary, steps, leave) => {
			scoreBar({ language });

			expect(screen.getByRole("group", { name: you })).toBeInTheDocument();
			expect(screen.getByRole("group", { name: computer })).toHaveTextContent(
				summary,
			);
			expect(
				screen.getAllByRole("listitem").map((step) => step.textContent),
			).toEqual(steps);
			expect(screen.getByRole("button", { name: leave })).toBeInTheDocument();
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
			["← →", "The Card before or after, when enlarged"],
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

/** One side's result: its total and how many Combinations it made. */
const side = (total: number, combinations: number): SideResult => ({
	combinations: Array.from(
		{ length: combinations },
		(_, turn) => ({ points: 1, founder: false, turn }) as ScoredCombination,
	),
	combinationPoints: total,
	completeSchools: [],
	compensationPoints: 0,
	total,
});

const gameOver = (result: GameResult, language: Language = "English") =>
	render(
		<MemoryRouter>
			<GameOverCard
				language={language}
				result={result}
				you={0}
				onPlayAgain={noop}
			/>
		</MemoryRouter>,
	);

describe("game over card", () => {
	it("says who won and the final score, focused on Play again", async () => {
		const { container } = gameOver({
			sides: [side(23, 5), side(19, 4)],
			winner: 0,
			decidedBy: "score",
		});

		const card = screen.getByRole("dialog", { name: "You win!" });
		expect(card).toHaveTextContent("You 23 · Computer 19");
		expect(card).not.toHaveTextContent("Tied on points");
		expect(
			within(card).getByRole("button", { name: "Play again" }),
		).toHaveFocus();
		expect(
			within(card).getByRole("link", { name: "Main Menu" }),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("says how a tie on points was settled", () => {
		gameOver({
			sides: [side(20, 4), side(20, 5)],
			winner: 1,
			decidedBy: "combinations",
		});

		const card = screen.getByRole("dialog", { name: "You lose" });
		expect(card).toHaveTextContent(
			"Tied on points: decided by Combinations made, 4 to 5.",
		);
	});

	it.each([
		[
			"Portuguese",
			"Empate",
			"Você 20 · Computador 20",
			"Jogar de novo",
			"Menu Principal",
		],
		[
			"Spanish",
			"Empate",
			"Tú 20 · Computadora 20",
			"Jugar de nuevo",
			"Menú Principal",
		],
	] as const)("speaks %s", (language, title, score, again, menu) => {
		gameOver(
			{ sides: [side(20, 4), side(20, 4)], winner: null, decidedBy: "draw" },
			language,
		);

		const card = screen.getByRole("dialog", { name: title });
		expect(card).toHaveTextContent(score);
		expect(within(card).getByRole("button", { name: again })).toHaveFocus();
		expect(within(card).getByRole("link", { name: menu })).toBeInTheDocument();
	});
});

describe("leave prompt", () => {
	it("asks to leave, with Keep playing focused", async () => {
		useSettings.setState({ language: "English" });
		const calls: string[] = [];
		const { container } = render(
			<LeavePrompt
				onLeave={() => calls.push("leave")}
				onStay={() => calls.push("stay")}
			/>,
		);

		const prompt = screen.getByRole("alertdialog", {
			name: "Leave this game?",
		});
		expect(prompt).toHaveAccessibleDescription(
			"Your progress in this game will be lost.",
		);
		expect(
			within(prompt).getByRole("button", { name: "Keep playing" }),
		).toHaveFocus();
		expect(await axe(container)).toHaveNoViolations();

		fireEvent.keyDown(prompt, { key: "Escape" });
		within(prompt).getByRole("button", { name: "Leave" }).click();
		expect(calls).toEqual(["stay", "leave"]);
	});

	it.each([
		["Portuguese", "Sair deste jogo?", "Continuar jogando", "Sair"],
		["Spanish", "¿Salir de esta partida?", "Seguir jugando", "Salir"],
	] as const)("speaks %s", (language, title, stay, leave) => {
		useSettings.setState({ language });
		render(<LeavePrompt onLeave={noop} onStay={noop} />);

		const prompt = screen.getByRole("alertdialog", { name: title });
		expect(within(prompt).getByRole("button", { name: stay })).toHaveFocus();
		expect(
			within(prompt).getByRole("button", { name: leave }),
		).toBeInTheDocument();
	});
});
