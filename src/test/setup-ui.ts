import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, expect } from "vitest";
import type { AxeMatchers } from "vitest-axe";
import * as axeMatchers from "vitest-axe/matchers";

expect.extend(axeMatchers);

afterEach(() => {
	cleanup();
});

declare module "vitest" {
	// vitest-axe 0.1 only augments the legacy `Vi` namespace, so register its
	// matcher on Vitest's own Assertion type.
	interface Assertion<R, T> extends AxeMatchers {}
	interface AsymmetricMatchersContaining extends AxeMatchers {}
}
