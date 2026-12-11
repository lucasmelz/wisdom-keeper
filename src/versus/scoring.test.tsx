import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Language } from "../cards";
import type { ScoredCombination } from "../engine";
import { axe } from "../test/axe";
import { CombinationBanner } from "./CombinationBanner";
import { HistoryDrawer, HistoryTab } from "./HistoryDrawer";

// How the table shows why Combinations score: the reason banner when one
// forms, and the history drawer of every Combination. Rendered from plain props; the 3D table never starts in happy-dom.

const thalesTheorem: ScoredCombination = {
	combination: { kind: "idea", philosopher: "thales", idea: "thales-theorem" },
	points: 3,
	founder: false,
	turn: 9,
};

const thalesFounded: ScoredCombination = {
	combination: {
		kind: "school",
		philosopher: "thales",
		school: "ionian-school",
	},
	points: 3,
	founder: true,
	turn: 3,
};

const xenocratesPlatonic: ScoredCombination = {
	combination: {
		kind: "school",
		philosopher: "xenocrates",
		school: "platonic-school",
	},
	points: 2,
	founder: false,
	turn: 6,
};

describe("the reason banner", () => {
	it("names the points and why the Combination scored", async () => {
		const { container } = render(
			<CombinationBanner language="English" scored={thalesTheorem} />,
		);

		const banner = screen.getByRole("status");
		expect(banner).toHaveTextContent(
			"Combination · +3Thales of Miletus held “Thales's Theorem”",
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each<[ScoredCombination, string]>([
		[thalesFounded, "Thales of Miletus founded the Ionian School"],
		[xenocratesPlatonic, "Xenocrates belongs to the Platonic School"],
	])("gives the reason for a Philosopher with a School", (scored, reason) => {
		render(<CombinationBanner language="English" scored={scored} />);

		expect(screen.getByRole("status")).toHaveTextContent(reason);
	});

	it.each<[Language, string]>([
		[
			"Portuguese",
			"Combinação · +3Tales de Mileto defendia “Teorema de Tales”",
		],
		["Spanish", "Combinación · +3Tales de Mileto sostenía “Teorema de Tales”"],
	])("is written in %s", async (language, text) => {
		const { container } = render(
			<CombinationBanner language={language} scored={thalesTheorem} />,
		);

		expect(screen.getByRole("status")).toHaveTextContent(text);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("never takes the focus from where the player is", () => {
		const button = document.createElement("button");
		document.body.append(button);
		button.focus();

		render(<CombinationBanner language="English" scored={thalesTheorem} />);

		expect(document.activeElement).toBe(button);
		button.remove();
	});
});

const pythagorasNumbers: ScoredCombination = {
	combination: { kind: "idea", philosopher: "pythagoras", idea: "numbers" },
	points: 3,
	founder: false,
	turn: 9,
};

const heraclitusFounded: ScoredCombination = {
	combination: {
		kind: "school",
		philosopher: "heraclitus",
		school: "heraclitean-school",
	},
	points: 3,
	founder: true,
	turn: 6,
};

const heraclitusFire: ScoredCombination = {
	combination: {
		kind: "idea",
		philosopher: "heraclitus",
		idea: "fire-as-symbol-of-change",
	},
	points: 3,
	founder: false,
	turn: 8,
};

/** You (Seat 0) and the Computer (Seat 1), in the order each formed them. */
const formed: [ScoredCombination[], ScoredCombination[]] = [
	[thalesFounded, pythagorasNumbers],
	[heraclitusFounded, heraclitusFire],
];

const drawer = (props: Partial<Parameters<typeof HistoryDrawer>[0]> = {}) =>
	render(
		<HistoryDrawer
			language="English"
			combinations={formed}
			you={0}
			onClose={() => {}}
			{...props}
		/>,
	);

const rows = () =>
	within(screen.getByRole("list"))
		.getAllByRole("listitem")
		.map((row) => row.textContent);

describe("the history drawer", () => {
	it("lists every Combination of both sides, newest first", async () => {
		const { container } = drawer();

		const history = screen.getByRole("complementary", { name: "History" });
		expect(history).toHaveTextContent("Every Combination, newest first");
		expect(rows()).toEqual([
			"Turn 9 · You Pythagoras held “The Numbers” +3",
			"Turn 8 · Computer Heraclitus held “Fire as symbol of change” +3",
			"Turn 6 · Computer Heraclitus founded the Heraclitean School +3",
			"Turn 3 · You Thales of Miletus founded the Ionian School +3",
		]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("keeps Combinations formed on the same turn newest first", () => {
		const school = { ...thalesFounded, turn: 5 };
		const idea = { ...thalesTheorem, turn: 5 };
		drawer({ combinations: [[school, idea], []] });

		expect(rows()).toEqual([
			"Turn 5 · You Thales of Miletus held “Thales's Theorem” +3",
			"Turn 5 · You Thales of Miletus founded the Ionian School +3",
		]);
	});

	it("names each side from your seat", () => {
		drawer({ you: 1 });

		expect(rows()[0]).toBe(
			"Turn 9 · Computer Pythagoras held “The Numbers” +3",
		);
	});

	it("says when no Combination has formed yet", async () => {
		const { container } = drawer({ combinations: [[], []] });

		expect(screen.getByRole("complementary")).toHaveTextContent(
			"No Combinations yet",
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each<[Language, string, string, string]>([
		[
			"Portuguese",
			"Histórico",
			"Todas as Combinações, da mais recente",
			"Turno 9 · Você Pitágoras defendia “Os Números” +3",
		],
		[
			"Spanish",
			"Historial",
			"Todas las Combinaciones, de la más reciente",
			"Turno 9 · Tú Pitágoras sostenía “Los Números” +3",
		],
	])("is written in %s", async (language, title, subtitle, first) => {
		const { container } = drawer({ language });

		expect(
			screen.getByRole("complementary", { name: title }),
		).toHaveTextContent(subtitle);
		expect(rows()[0]).toBe(first);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("takes the focus on opening, and gives it back on closing", () => {
		const tab = document.createElement("button");
		document.body.append(tab);
		tab.focus();

		const { unmount } = drawer();
		expect(document.activeElement).toBe(
			screen.getByRole("button", { name: "Close history" }),
		);

		unmount();
		expect(document.activeElement).toBe(tab);
		tab.remove();
	});

	it("closes from its button and with Esc", () => {
		let closed = 0;
		drawer({ onClose: () => closed++ });

		fireEvent.click(screen.getByRole("button", { name: "Close history" }));
		fireEvent.keyDown(screen.getByRole("complementary"), { key: "Escape" });

		expect(closed).toBe(2);
	});
});

describe("the history tab", () => {
	it.each<[Language, string, string]>([
		["English", "Open history (H)", "History · H"],
		["Portuguese", "Abrir o histórico (H)", "Histórico · H"],
		["Spanish", "Abrir el historial (H)", "Historial · H"],
	])("opens the drawer, in %s", async (language, name, text) => {
		let opened = 0;
		const { container } = render(
			<HistoryTab language={language} onOpen={() => opened++} />,
		);

		const tab = screen.getByRole("button", { name });
		expect(tab).toHaveTextContent(text);
		fireEvent.click(tab);
		expect(opened).toBe(1);
		expect(await axe(container)).toHaveNoViolations();
	});
});
