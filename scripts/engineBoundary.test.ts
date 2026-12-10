import { spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// The Versus engine must stay pure TypeScript. A Biome rule (biome.json,
// "overrides") bans React and Three.js imports in src/engine; CI runs no
// linter, so these tests run Biome to keep the rule and the engine honest.

const root = join(import.meta.dirname, "..");
const biome = join(root, "node_modules", ".bin", "biome");

/** Lints files as if they sat at these paths in the repo. */
const lint = (cwd: string, paths: string[]) =>
	spawnSync(biome, ["lint", `--config-path=${root}`, ...paths], {
		cwd,
		encoding: "utf8",
	});

const scratch = mkdtempSync(join(tmpdir(), "engine-boundary-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

/** Lints one file of source as `path`, outside the real source tree. */
const lintAs = (path: string, source: string) => {
	const file = join(scratch, path);
	mkdirSync(join(file, ".."), { recursive: true });
	writeFileSync(file, source);
	return lint(scratch, [path]);
};

describe("the engine's import boundary", () => {
	it.each([
		["React", 'import { useState } from "react";\n\nexport { useState };\n'],
		["Three.js", 'import { Vector3 } from "three";\n\nexport { Vector3 };\n'],
		[
			"React Three Fiber",
			'import { useFrame } from "@react-three/fiber";\n\nexport { useFrame };\n',
		],
	])("fails the lint when the engine imports %s", (_, source) => {
		const result = lintAs("src/engine/fixture.ts", source);
		expect(result.status).not.toBe(0);
		expect(result.stdout + result.stderr).toContain("noRestrictedImports");
	});

	it("allows those imports outside the engine", () => {
		const result = lintAs(
			"src/versus/fixture.ts",
			'import { useState } from "react";\n\nexport { useState };\n',
		);
		expect(result.error).toBeUndefined();
		expect(result.stdout + result.stderr).not.toContain("noRestrictedImports");
		expect(result.status).toBe(0);
	});

	it("passes for the engine as it is", () => {
		const result = lint(root, ["src/engine"]);
		expect(result.error).toBeUndefined();
		expect(result.stdout + result.stderr).not.toContain("noRestrictedImports");
		expect(result.status).toBe(0);
	});
});

/**
 * Every module a source file names: imports (type-only and side-effect),
 * re-exports and dynamic `import()`, in either kind of quotes.
 */
const importsOf = (text: string): string[] =>
	[...text.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*(["'])([^"']+)\1/g)].map(
		(match) => match[2] as string,
	);

const engine = join(root, "src", "engine");
const allowed = [engine, join(root, "src", "cards")];

/** The imports of an engine file that reach outside the engine and Cards. */
const outsideImports = (file: string, text: string): string[] =>
	importsOf(text).filter((specifier) => {
		if (!specifier.startsWith(".")) return true;
		const target = resolve(dirname(file), specifier);
		return !allowed.some((dir) => !relative(dir, target).startsWith(".."));
	});

describe("the engine's dependencies", () => {
	// Biome's rule matches exact package names only, so subpaths such as
	// "three/examples/jsm/..." and relative imports of UI code would slip
	// through. The engine may import only itself and the shared Card data.
	const sources = (readdirSync(engine, { recursive: true }) as string[])
		.filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))
		.map((path) => join(engine, path));

	it.each(sources)("%s imports only the engine and the Card data", (file) => {
		expect(outsideImports(file, readFileSync(file, "utf8"))).toEqual([]);
	});

	it("catches every way of importing, from any engine folder", () => {
		const file = join(engine, "computer", "choose.ts");
		const text = [
			'import { a } from "../game";',
			'import type { B } from "../../cards";',
			'export * from "./weights";',
			'import "three/examples/jsm/controls/OrbitControls.js";',
			"import { useStore } from '../../versus/store';",
			'const lazy = () => import("../../gallery/Inspector");',
			'export { x } from "react";',
		].join("\n");
		expect(outsideImports(file, text)).toEqual([
			"three/examples/jsm/controls/OrbitControls.js",
			"../../versus/store",
			"../../gallery/Inspector",
			"react",
		]);
	});
});
