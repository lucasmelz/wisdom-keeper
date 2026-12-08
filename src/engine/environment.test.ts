import { describe, expect, it } from "vitest";

// Smoke test for the `engine` Vitest project. The engine is pure TypeScript,
// so its tests run in Node with no DOM to lean on.
describe("engine test environment", () => {
	it("runs without a DOM", () => {
		expect(typeof window).toBe("undefined");
		expect(typeof document).toBe("undefined");
	});
});
