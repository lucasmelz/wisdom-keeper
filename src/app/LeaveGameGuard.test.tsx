import { act, fireEvent, render, screen } from "@testing-library/react";
import {
	Link,
	RouterProvider,
	createMemoryRouter,
	useNavigate,
} from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { axe } from "../test/axe";
import { LeaveGameGuard, leavingGame } from "./LeaveGameGuard";
import { defaultSettings, useSettings } from "./settings";

const GameScreen = ({ inGame }: { inGame: boolean }) => {
	const navigate = useNavigate();
	return (
		<div>
			<h1>Game</h1>
			<LeaveGameGuard when={inGame} />
			<Link to="/">Menu</Link>
			<button
				type="button"
				onClick={() => navigate("/", { state: leavingGame })}
			>
				Exit
			</button>
		</div>
	);
};

const renderGame = ({ inGame = true }: { inGame?: boolean } = {}) => {
	const router = createMemoryRouter(
		[
			{ path: "/", element: <h1>Start menu</h1> },
			{ path: "/game", element: <GameScreen inGame={inGame} /> },
		],
		{ initialEntries: ["/", "/game"], initialIndex: 1 },
	);
	const view = render(<RouterProvider router={router} />);
	return { router, ...view };
};

beforeEach(() => {
	useSettings.setState(defaultSettings);
});

describe("leave this game? prompt", () => {
	it("asks before leaving a game, and stays on Keep playing", () => {
		const { router } = renderGame();

		fireEvent.click(screen.getByRole("link", { name: "Menu" }));

		const prompt = screen.getByRole("alertdialog", {
			name: "Leave this game?",
		});
		expect(prompt).toHaveTextContent(
			"Your progress in this game will be lost.",
		);
		expect(screen.getByRole("button", { name: "Keep playing" })).toHaveFocus();

		fireEvent.click(screen.getByRole("button", { name: "Keep playing" }));

		expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
		expect(router.state.location.pathname).toBe("/game");
	});

	it("leaves on Leave", async () => {
		const { router } = renderGame();

		fireEvent.click(screen.getByRole("link", { name: "Menu" }));
		fireEvent.click(screen.getByRole("button", { name: "Leave" }));

		expect(
			await screen.findByRole("heading", { name: "Start menu" }),
		).toBeInTheDocument();
		expect(router.state.location.pathname).toBe("/");
	});

	it("catches the browser's Back button too", async () => {
		const { router } = renderGame();

		await act(() => router.navigate(-1));

		expect(screen.getByRole("alertdialog")).toBeInTheDocument();
		expect(router.state.location.pathname).toBe("/game");
	});

	it("stays when Escape is pressed", () => {
		const { router } = renderGame();
		fireEvent.click(screen.getByRole("link", { name: "Menu" }));

		fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });

		expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
		expect(router.state.location.pathname).toBe("/game");
	});

	it("lets the game's own exit through without asking", async () => {
		renderGame();

		fireEvent.click(screen.getByRole("button", { name: "Exit" }));

		expect(
			await screen.findByRole("heading", { name: "Start menu" }),
		).toBeInTheDocument();
		expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
	});

	it("doesn't ask when no game is in progress", async () => {
		renderGame({ inGame: false });

		fireEvent.click(screen.getByRole("link", { name: "Menu" }));

		expect(
			await screen.findByRole("heading", { name: "Start menu" }),
		).toBeInTheDocument();
	});

	it.each([
		[
			"Portuguese",
			"Sair deste jogo?",
			"Seu progresso neste jogo será perdido.",
			"Sair",
			"Continuar jogando",
		],
		[
			"Spanish",
			"¿Salir de esta partida?",
			"Se perderá tu progreso en esta partida.",
			"Salir",
			"Seguir jugando",
		],
	] as const)("speaks %s", (language, title, body, leave, keepPlaying) => {
		useSettings.setState({ language });
		renderGame();

		fireEvent.click(screen.getByRole("link", { name: "Menu" }));

		expect(screen.getByRole("alertdialog", { name: title })).toHaveTextContent(
			body,
		);
		expect(screen.getByRole("button", { name: leave })).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: keepPlaying }),
		).toBeInTheDocument();
	});

	it("has no serious accessibility violations", async () => {
		const { container } = renderGame();

		fireEvent.click(screen.getByRole("link", { name: "Menu" }));

		expect(await axe(container)).toHaveNoViolations();
	});
});
