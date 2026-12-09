import { fireEvent, render, screen, within } from "@testing-library/react";
import { RouterProvider, createMemoryRouter, useParams } from "react-router";
import { describe, expect, it } from "vitest";
import type { Language } from "../cards";
import { axe } from "../test/axe";
import { CardInfo, CombinationList } from "./CardStudy";
import { type StudyEntry, studyEntry } from "./study";

const ShowCard = () => <p>Showing {useParams().cardId}</p>;

const renderSidebar = (entry: StudyEntry, language: Language = "English") => {
	const router = createMemoryRouter(
		[
			{
				path: "/gallery/:cardId",
				element: (
					<>
						<CardInfo entry={entry} language={language} />
						<CombinationList entry={entry} language={language} />
						<ShowCard />
					</>
				),
			},
		],
		{ initialEntries: [`/gallery/${entry.id}`] },
	);
	const view = render(<RouterProvider router={router} />);
	return { router, ...view };
};

describe("What the inspector says about a Card", () => {
	it("shows the Card type, School, dates and description", () => {
		renderSidebar(studyEntry("plato", "English"));

		const sidebar = screen.getByRole("region", { name: "Plato" });
		expect(sidebar).not.toHaveTextContent("Combinations");
		expect(
			within(sidebar).getByRole("heading", { name: "Plato" }),
		).toBeInTheDocument();
		expect(sidebar).toHaveTextContent("Philosopher · Platonic School");
		expect(sidebar).toHaveTextContent("born c. 428 BC");
		expect(sidebar).toHaveTextContent(
			"Student of Socrates and teacher of Aristotle",
		);
	});

	it("lists each Combination with its Versus points as a link to the other Card", () => {
		const { router } = renderSidebar(studyEntry("plato", "English"));

		expect(
			screen.getByRole("heading", { name: "Combinations" }),
		).toBeInTheDocument();
		const links = within(screen.getByRole("list")).getAllByRole("link");
		expect(links.map((link) => link.getAttribute("aria-label"))).toEqual([
			"Platonic School, School they founded, +3 points",
			"Theory of Forms, Idea they held, +3 points",
			"Allegory of the Cave, Idea they held, +3 points",
		]);
		expect(links[1]).toHaveAttribute("href", "/gallery/theory-of-forms");

		fireEvent.click(screen.getByRole("link", { name: /^Theory of Forms/ }));

		expect(router.state.location.pathname).toBe("/gallery/theory-of-forms");
		expect(screen.getByText("Showing theory-of-forms")).toBeInTheDocument();
	});

	it("puts every Combination in the Tab order, in study order", () => {
		renderSidebar(studyEntry("platonic-school", "English"));

		const links = screen.getAllByRole("link");
		expect(links.map((link) => link.getAttribute("href"))).toEqual([
			"/gallery/plato",
			"/gallery/speusippus",
			"/gallery/xenocrates",
		]);
		for (const link of links) expect(link.tabIndex).toBe(0);
	});

	it("shows the study note only when the Card has one", () => {
		const withNote = {
			...studyEntry("plato", "English"),
			studyText: "Read the Republic.",
		};
		const { unmount } = renderSidebar(withNote);

		expect(
			screen.getByRole("heading", { name: "Study note" }),
		).toBeInTheDocument();
		expect(screen.getByText("Read the Republic.")).toBeInTheDocument();
		unmount();

		renderSidebar(studyEntry("plato", "English"));
		expect(
			screen.queryByRole("heading", { name: "Study note" }),
		).not.toBeInTheDocument();
	});

	it.each([
		[
			"Portuguese",
			"Platão",
			"Filósofo · Escola Platônica",
			"Nascimento: c. 428 a.C.",
			"Combinações",
			"Escola Platônica, Escola que fundou, +3 pontos",
		],
		[
			"Spanish",
			"Platón",
			"Filósofo · Escuela Platónica",
			"Nacimiento: c. 428 a. C.",
			"Combinaciones",
			"Escuela Platónica, Escuela que fundó, +3 puntos",
		],
	] as const)(
		"is written in %s",
		(language, name, kindAndSchool, dates, combinations, firstLink) => {
			renderSidebar(studyEntry("plato", language), language);

			const sidebar = screen.getByRole("region", { name });
			expect(sidebar).toHaveTextContent(kindAndSchool);
			expect(sidebar).toHaveTextContent(dates);
			expect(
				screen.getByRole("heading", { name: combinations }),
			).toBeInTheDocument();
			expect(screen.getByRole("link", { name: firstLink })).toBeInTheDocument();
		},
	);

	it.each(["English", "Portuguese", "Spanish"] as const)(
		"has no serious accessibility violations in %s",
		async (language) => {
			const { container } = renderSidebar(
				{ ...studyEntry("four-causes", language), studyText: "Note." },
				language,
			);

			expect(await axe(container)).toHaveNoViolations();
		},
	);
});
