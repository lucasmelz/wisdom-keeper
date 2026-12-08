import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "./axe";

// Smoke test for the `ui` Vitest project: happy-dom, Testing Library,
// jest-dom matchers and vitest-axe all wired up.
function Counter() {
	const [count, setCount] = useState(0);
	return (
		<main>
			<h1>Smoke</h1>
			<button type="button" onClick={() => setCount(count + 1)}>
				Clicked {count} times
			</button>
		</main>
	);
}

describe("ui test environment", () => {
	it("renders, reacts to clicks and passes axe", async () => {
		const { container } = render(<Counter />);

		fireEvent.click(screen.getByRole("button", { name: "Clicked 0 times" }));

		expect(
			screen.getByRole("button", { name: "Clicked 1 times" }),
		).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("fails axe for a serious violation", async () => {
		// biome-ignore lint/a11y/useAltText: the missing alt is the violation under test
		const { container } = render(<img src="/phi.svg" />);

		expect(await axe(container)).not.toHaveNoViolations();
	});
});
