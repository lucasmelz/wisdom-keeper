import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { Combination, Language } from "../cards";
import {
	type CompleteSchool,
	type GameResult,
	type GameState,
	type Move,
	type ScoredCombination,
	type SideResult,
	applyMove,
	createGame,
	defaultRules,
	legalMoves,
} from "../engine";
import { stacked } from "../engine/scripted";
import { axe } from "../test/axe";
import { Ledger, type RoomRematch } from "./Ledger";

// The end-of-game ledger, rendered from a game's result.

const scored = (
	combination: Combination,
	points: number,
	founder = false,
): ScoredCombination => ({ combination, points, founder, turn: 1 });

const side = (
	combinations: ScoredCombination[],
	completeSchools: CompleteSchool[] = [],
	compensationPoints = 0,
): SideResult => {
	const combinationPoints = combinations.reduce((sum, c) => sum + c.points, 0);
	const bonus = completeSchools.reduce((sum, s) => sum + s.points, 0);
	return {
		combinations,
		combinationPoints,
		completeSchools,
		compensationPoints,
		total: combinationPoints + bonus + compensationPoints,
	};
};

/** Much as drawn on the ledger artboard: you 11, the Computer 10. */
const yours = side([
	scored(
		{ kind: "school", philosopher: "thales", school: "ionian-school" },
		3,
		true,
	),
	scored(
		{
			kind: "idea",
			philosopher: "thales",
			idea: "water-as-primordial-principle",
		},
		3,
	),
	scored({ kind: "idea", philosopher: "thales", idea: "thales-theorem" }, 3),
	scored(
		{ kind: "school", philosopher: "anaximenes", school: "ionian-school" },
		2,
	),
]);
const theirs = side(
	[
		scored(
			{
				kind: "school",
				philosopher: "heraclitus",
				school: "heraclitean-school",
			},
			3,
			true,
		),
		scored(
			{ kind: "school", philosopher: "cratylus", school: "heraclitean-school" },
			2,
		),
	],
	[{ school: "heraclitean-school", points: 5 }],
);

const win: GameResult = {
	sides: [yours, theirs],
	winner: 0,
	decidedBy: "score",
};

const ledger = (
	result: GameResult,
	props: {
		language?: Language;
		onRematch?: () => void;
		onChangeSettings?: () => void;
		onSeeTable?: () => void;
	} = {},
) =>
	render(
		<MemoryRouter>
			<Ledger
				language={props.language ?? "English"}
				result={result}
				you={0}
				against={{ kind: "computer", difficulty: "normal" }}
				turnsEach={14}
				onRematch={props.onRematch ?? (() => {})}
				onChangeSettings={props.onChangeSettings ?? (() => {})}
				onSeeTable={props.onSeeTable ?? (() => {})}
			/>
		</MemoryRouter>,
	);

/** The rows listed under a heading in one side's column. */
const rows = (column: string, heading: string) => {
	const region = screen.getByRole("region", { name: column });
	const list = within(region).getByRole("list", { name: heading });
	return within(list)
		.getAllByRole("listitem")
		.map((row) => row.textContent);
};

/** The ledger's buttons and links, in the order Tab reaches them. */
const buttonsInOrder = () =>
	Array.from(
		document.querySelectorAll("button, a"),
		(control) => control.textContent,
	);

const total = (column: string) =>
	within(screen.getByRole("region", { name: column })).getByTestId("total")
		.textContent;

describe("the ledger", () => {
	it("says who won, after how many turns, and the score", async () => {
		const { container } = ledger(win);

		expect(
			screen.getByRole("heading", { name: "You win!" }),
		).toBeInTheDocument();
		expect(screen.getByText("The ledger · 14 turns each")).toBeInTheDocument();
		expect(screen.getByTestId("score")).toHaveTextContent(
			"You 11 – Computer 10",
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("lists each side's Combinations with their reasons and points", () => {
		ledger(win);

		expect(
			within(screen.getByRole("region", { name: "You" })).getByText(
				"4 Combinations",
			),
		).toBeInTheDocument();
		expect(rows("You", "Combinations")).toEqual([
			"Thales of Miletus founded the Ionian School +3",
			"Thales of Miletus held “Water as the Primordial Principle” +3",
			"Thales of Miletus held “Thales's Theorem” +3",
			"Anaximenes of Miletus belongs to the Ionian School +2",
		]);
		expect(rows("Computer · Normal", "Combinations")).toEqual([
			"Heraclitus founded the Heraclitean School +3",
			"Cratylus belongs to the Heraclitean School +2",
		]);
	});

	it("lists each side's Complete Schools, or none, and its total", () => {
		ledger(win);

		expect(rows("You", "Complete Schools")).toEqual(["None this game —"]);
		expect(total("You")).toBe("Total 11");
		expect(rows("Computer · Normal", "Complete Schools")).toEqual([
			"Heraclitean School +5",
		]);
		expect(total("Computer · Normal")).toBe("Total 10");
	});

	it("shows a side with no Combinations as none", () => {
		ledger({
			sides: [side([]), theirs],
			winner: 1,
			decidedBy: "score",
		});

		expect(
			screen.getByRole("heading", { name: "You lose" }),
		).toBeInTheDocument();
		expect(rows("You", "Combinations")).toEqual(["None this game —"]);
	});

	it("adds the points for going second, when the rules give them", () => {
		ledger({
			sides: [yours, side(theirs.combinations, theirs.completeSchools, 2)],
			winner: 0,
			decidedBy: "score",
		});

		expect(rows("Computer · Normal", "Complete Schools")).toEqual([
			"Heraclitean School +5",
		]);
		expect(rows("Computer · Normal", "Going second")).toEqual([
			"Bonus points +2",
		]);
		expect(total("Computer · Normal")).toBe("Total 12");
	});

	it("explains a tie on points beside each Total", () => {
		const eleven = side(
			[...theirs.combinations, ...theirs.combinations.slice(0, 1)],
			[{ school: "heraclitean-school", points: 3 }],
		);
		ledger({ sides: [yours, eleven], winner: 0, decidedBy: "combinations" });

		expect(
			screen.getByRole("heading", { name: "You win!" }),
		).toBeInTheDocument();
		expect(total("You")).toBe("Total decided by Combinations made, 4 to 3 11");
		expect(total("Computer · Normal")).toBe("Total 3 Combinations made 11");
	});

	it("shows a draw with each side's Combinations made", () => {
		ledger({ sides: [yours, yours], winner: null, decidedBy: "draw" });

		expect(screen.getByRole("heading", { name: "Draw" })).toBeInTheDocument();
		expect(total("You")).toBe("Total 4 Combinations made 11");
		expect(total("Computer · Normal")).toBe("Total 4 Combinations made 11");
	});

	it("says nothing of Combinations made beside a Total when the score decided it", () => {
		ledger(win);

		expect(screen.queryByText(/Combinations made/)).toBeNull();
		expect(screen.queryByText("Going second")).toBeNull();
	});
});

/**
 * Plays a stacked game to its end: you play these Cards in this order, one
 * a turn, and otherwise play nothing; the Computer only ever plays nothing.
 * Both draw from the Deck while it lasts, then from the Agora.
 */
const playScripted = (plays: string[], hands: [string[], string[]]) => {
	let state: GameState = createGame(
		1,
		defaultRules,
		stacked({
			hands,
			agora: ["zeno", "philolaus", "socrates"],
			deck: [
				"air",
				"apeiron",
				"numbers",
				"homoeomeria",
				"know-thyself",
				"golden-mean",
			],
		}),
	);
	const toPlay = [...plays];
	while (state.step !== "over") {
		const moves = legalMoves(state);
		const pick = (kind: Move["kind"]) =>
			moves.find((move) => move.kind === kind);
		const next = toPlay[0];
		const move =
			state.step === "draw"
				? (pick("drawDeck") ?? pick("drawAgora"))
				: state.step === "discard"
					? pick("discard")
					: state.toAct === 0 && next !== undefined
						? moves.find((m) => m.kind === "play" && m.card === next)
						: pick("playNothing");
		if (move === undefined) throw new Error(`No move at step ${state.step}`);
		if (move.kind === "play") toPlay.shift();
		state = applyMove(state, move).state;
	}
	return state;
};

describe("the ledger of a scripted game", () => {
	it("lists what each side scored, as the engine scored it", () => {
		const state = playScripted(
			[
				"ionian-school",
				"thales",
				"water-as-primordial-principle",
				"thales-theorem",
				"anaximander",
			],
			[
				[
					"ionian-school",
					"thales",
					"water-as-primordial-principle",
					"thales-theorem",
					"anaximander",
				],
				["anaximenes", "cratylus", "melissus", "strato", "anaxagoras"],
			],
		);
		if (state.result === null) throw new Error("The game didn't end");
		render(
			<MemoryRouter>
				<Ledger
					language="English"
					result={state.result}
					you={0}
					against={{ kind: "computer", difficulty: "hard" }}
					turnsEach={state.sides[0].turns}
					onRematch={() => {}}
					onChangeSettings={() => {}}
					onSeeTable={() => {}}
				/>
			</MemoryRouter>,
		);

		expect(
			screen.getByRole("heading", { name: "You win!" }),
		).toBeInTheDocument();
		expect(screen.getByText("The ledger · 5 turns each")).toBeInTheDocument();
		expect(rows("You", "Combinations")).toEqual([
			"Thales of Miletus founded the Ionian School +3",
			"Thales of Miletus held “Water as the Primordial Principle” +3",
			"Thales of Miletus held “Thales's Theorem” +3",
			"Anaximander of Miletus belongs to the Ionian School +2",
		]);
		// Anaximenes, the Ionian School's third Philosopher, stayed in the
		// Computer's Hand.
		expect(rows("You", "Complete Schools")).toEqual(["None this game —"]);
		expect(total("You")).toBe("Total 11");
		expect(rows("Computer · Hard", "Combinations")).toEqual([
			"None this game —",
		]);
		expect(total("Computer · Hard")).toBe("Total 0");
	});
});

describe("the ledger's buttons", () => {
	it("focuses Rematch, and each button does what it says", () => {
		const onRematch = vi.fn();
		const onChangeSettings = vi.fn();
		const onSeeTable = vi.fn();
		ledger(win, { onRematch, onChangeSettings, onSeeTable });

		const rematch = screen.getByRole("button", { name: "Rematch" });
		expect(rematch).toHaveFocus();
		fireEvent.click(rematch);
		expect(onRematch).toHaveBeenCalledOnce();

		fireEvent.click(screen.getByRole("button", { name: "Change settings" }));
		expect(onChangeSettings).toHaveBeenCalledOnce();

		fireEvent.click(screen.getByRole("button", { name: "See the table" }));
		expect(onSeeTable).toHaveBeenCalledOnce();

		expect(screen.getByRole("link", { name: "Main menu" })).toHaveAttribute(
			"href",
			"/",
		);
	});

	it("keeps the buttons in the order drawn, for Tab", () => {
		ledger(win);

		expect(buttonsInOrder()).toEqual([
			"Rematch",
			"Change settings",
			"Main menu",
			"See the table",
		]);
	});
});

describe("the ledger in other languages", () => {
	it.each([
		[
			"Portuguese",
			"Você venceu!",
			"O placar · 14 turnos cada",
			"Computador · Normal",
			"Tales de Mileto fundou a Escola Jônica +3",
			"Escola Heraclítica +5",
			["Revanche", "Mudar opções", "Menu principal", "Ver a mesa"],
		],
		[
			"Spanish",
			"¡Ganaste!",
			"El marcador · 14 turnos cada uno",
			"Computadora · Normal",
			"Tales de Mileto fundó la Escuela Jónica +3",
			"Escuela Heraclitiana +5",
			["Revancha", "Cambiar opciones", "Menú principal", "Ver la mesa"],
		],
	] as const)(
		"speaks %s",
		async (language, title, eyebrow, computer, founded, school, buttons) => {
			const { container } = ledger(win, { language });

			expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
			expect(screen.getByText(eyebrow)).toBeInTheDocument();
			const combinations =
				language === "Portuguese" ? "Combinações" : "Combinaciones";
			const complete =
				language === "Portuguese" ? "Escolas Completas" : "Escuelas Completas";
			const mine = language === "Portuguese" ? "Você" : "Tú";
			expect(rows(mine, combinations)[0]).toBe(founded);
			expect(rows(computer, complete)).toEqual([school]);
			expect(buttonsInOrder()).toEqual(buttons);
			expect(await axe(container)).toHaveNoViolations();
		},
	);
});

describe("a Room's rematch on the ledger", () => {
	type Status = RoomRematch["status"];

	/** The ledger of a Room game, its rematch where `status` says. */
	const roomLedger = (
		status: Status,
		language: Language = "English",
		act: RoomRematch["act"] = () => {},
	) => {
		const page = (next: Status) => (
			<MemoryRouter>
				<Ledger
					language={language}
					result={win}
					you={0}
					against={{ kind: "online" }}
					turnsEach={14}
					roomRematch={{ status: next, act }}
					onChangeSettings={() => {}}
					onSeeTable={() => {}}
				/>
			</MemoryRouter>
		);
		const view = render(page(status));
		return { ...view, update: (next: Status) => view.rerender(page(next)) };
	};

	const rematchGroup = () => screen.getByRole("group", { name: "Rematch" });
	const said = () => screen.getByRole("status").textContent;

	it("offers a rematch from Rematch, focused first", () => {
		const act = vi.fn();
		roomLedger("none", "English", act);

		const rematch = screen.getByRole("button", { name: "Rematch" });
		expect(rematch).toHaveFocus();
		fireEvent.click(rematch);
		expect(act).toHaveBeenCalledWith("offer");
		expect(said()).toBe("");
	});

	it("waits on an offer made, which Cancel withdraws", () => {
		const act = vi.fn();
		roomLedger("offered", "English", act);

		expect(said()).toBe("Rematch offered. Waiting for your opponent…");
		expect(buttonsInOrder()).toEqual([
			"Cancel",
			"Change settings",
			"Main menu",
			"See the table",
		]);
		fireEvent.click(
			within(rematchGroup()).getByRole("button", { name: "Cancel" }),
		);
		expect(act).toHaveBeenCalledWith("cancel");
	});

	it("answers an offer received with Accept or Decline", () => {
		const act = vi.fn();
		roomLedger("received", "English", act);

		expect(said()).toBe("Your opponent wants a rematch");
		// Read on focus too: the offer may be there before the ledger opens.
		expect(rematchGroup()).toHaveAccessibleDescription(
			"Your opponent wants a rematch",
		);
		expect(buttonsInOrder()).toEqual([
			"Accept",
			"Decline",
			"Change settings",
			"Main menu",
			"See the table",
		]);
		expect(screen.getByRole("button", { name: "Accept" })).toHaveFocus();
		fireEvent.click(screen.getByRole("button", { name: "Accept" }));
		expect(act).toHaveBeenLastCalledWith("accept");
		fireEvent.click(screen.getByRole("button", { name: "Decline" }));
		expect(act).toHaveBeenLastCalledWith("decline");
	});

	it("says the opponent declined, and Rematch offers again", () => {
		const act = vi.fn();
		roomLedger("declined", "English", act);

		expect(said()).toBe("Your opponent declined the rematch.");
		const rematch = screen.getByRole("button", { name: "Rematch" });
		expect(rematch).toBeEnabled();
		fireEvent.click(rematch);
		expect(act).toHaveBeenCalledWith("offer");
	});

	it("says the opponent left the Room, and Rematch is disabled", () => {
		roomLedger("left");

		expect(said()).toBe("Your opponent left the Room.");
		expect(screen.getByRole("button", { name: "Rematch" })).toBeDisabled();
		expect(
			screen.getByRole("button", { name: "Change settings" }),
		).toHaveFocus();
	});

	it("moves focus to what replaced the button it was on", () => {
		const { update } = roomLedger("none");
		fireEvent.click(screen.getByRole("button", { name: "Rematch" }));

		update("offered");
		expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();

		update("received");
		expect(screen.getByRole("button", { name: "Accept" })).toHaveFocus();

		// Rematch can't take focus once the opponent left: the next button does.
		update("left");
		expect(
			screen.getByRole("button", { name: "Change settings" }),
		).toHaveFocus();
	});

	it("leaves focus where it is when it isn't on the rematch", () => {
		const { update } = roomLedger("none");
		const seeTable = screen.getByRole("button", { name: "See the table" });
		seeTable.focus();

		update("received");

		expect(seeTable).toHaveFocus();
		expect(said()).toBe("Your opponent wants a rematch");
	});

	it.each([
		[
			"English",
			[
				["offered", "Rematch offered. Waiting for your opponent…", ["Cancel"]],
				["received", "Your opponent wants a rematch", ["Accept", "Decline"]],
				["declined", "Your opponent declined the rematch.", ["Rematch"]],
				["left", "Your opponent left the Room.", ["Rematch"]],
			],
		],
		[
			"Portuguese",
			[
				["offered", "Revanche proposta. Aguardando resposta…", ["Cancelar"]],
				[
					"received",
					"Seu adversário quer uma revanche",
					["Aceitar", "Recusar"],
				],
				["declined", "Seu adversário recusou a revanche.", ["Revanche"]],
				["left", "Seu adversário saiu da Sala.", ["Revanche"]],
			],
		],
		[
			"Spanish",
			[
				["offered", "Revancha propuesta. Esperando respuesta…", ["Cancelar"]],
				["received", "Tu rival quiere la revancha", ["Aceptar", "Rechazar"]],
				["declined", "Tu rival rechazó la revancha.", ["Revancha"]],
				["left", "Tu rival salió de la Sala.", ["Revancha"]],
			],
		],
	] as const)("speaks %s, with no axe violations", async (language, states) => {
		const label = {
			English: "Rematch",
			Portuguese: "Revanche",
			Spanish: "Revancha",
		}[language];
		for (const [status, text, buttons] of states) {
			const { container, unmount } = roomLedger(status, language);
			const group = screen.getByRole("group", { name: label });
			expect(said()).toBe(text);
			expect(
				within(group)
					.getAllByRole("button")
					.map((button) => button.textContent),
			).toEqual(buttons);
			expect(await axe(container)).toHaveNoViolations();
			unmount();
		}
	});
});
