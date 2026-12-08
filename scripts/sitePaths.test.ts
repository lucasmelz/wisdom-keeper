import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
	findRootAbsolutePaths,
	findRootAbsolutePathsUnder,
	listSiteFiles,
} from "./sitePaths.ts";

const root = join(import.meta.dirname, "..");

describe("findRootAbsolutePaths", () => {
	const publicFiles = ["assets/sounds/victory.mp3", "phi.svg"];

	it("flags a listed file referenced from the domain root", () => {
		const text = [
			'new Audio("/assets/sounds/victory.mp3")',
			"background: url(/assets/sounds/victory.mp3);",
			'<link rel="icon" href="/phi.svg" />',
		].join("\n");

		expect(findRootAbsolutePaths(text, publicFiles)).toEqual([
			"/assets/sounds/victory.mp3",
			"/assets/sounds/victory.mp3",
			"/phi.svg",
		]);
	});

	it("accepts relative paths, other hosts and unlisted files", () => {
		const text = [
			'new Audio("assets/sounds/victory.mp3")',
			'<link rel="icon" href="./phi.svg" />',
			'<img src="https://example.com/phi.svg" />',
			'<script type="module" src="/src/main.jsx"></script>',
		].join("\n");

		expect(findRootAbsolutePaths(text, publicFiles)).toEqual([]);
	});
});

describe("listSiteFiles", () => {
	it("lists files under a folder as paths relative to it", () => {
		const files = listSiteFiles(join(root, "public"));

		expect(files).toContain("phi.svg");
		expect(files).toContain("assets/sounds/victory.mp3");
	});
});

describe("app sources", () => {
	it("reference public files only by relative path, so the site works from a sub-path", () => {
		const publicFiles = listSiteFiles(join(root, "public"));

		const offenders = [
			...findRootAbsolutePaths(
				readFileSync(join(root, "index.html"), "utf8"),
				publicFiles,
			).map((path) => `index.html: ${path}`),
			...findRootAbsolutePathsUnder(
				join(root, "src"),
				/\.(tsx?|jsx?|css)$/,
				publicFiles,
			).map((offender) => `src/${offender}`),
		];

		expect(offenders).toEqual([]);
	});
});
