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

// The Versus engine and the Room sessions must stay pure TypeScript. Biome
// rules (biome.json, "overrides") ban React and Three.js imports in
// src/engine, and those plus PeerJS in src/online/session; CI runs no linter,
// so these tests run Biome to keep the rules and the code honest.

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
const cards = join(root, "src", "cards");
const allowed = [engine, cards];

/**
 * The imports of a file that reach outside the allowed folders (by default
 * the engine and Cards): any package, or a relative path elsewhere.
 */
const outsideImports = (
	file: string,
	text: string,
	inside: string[] = allowed,
): string[] =>
	importsOf(text).filter((specifier) => {
		if (!specifier.startsWith(".")) return true;
		const target = resolve(dirname(file), specifier);
		return !inside.some((dir) => !relative(dir, target).startsWith(".."));
	});

describe("the Room sessions' import boundary", () => {
	it.each([
		["React", 'import { useState } from "react";\n\nexport { useState };\n'],
		["Three.js", 'import { Vector3 } from "three";\n\nexport { Vector3 };\n'],
		["PeerJS", 'import { Peer } from "peerjs";\n\nexport { Peer };\n'],
	])("fails the lint when a session imports %s", (_, source) => {
		const result = lintAs("src/online/session/fixture.ts", source);
		expect(result.status).not.toBe(0);
		expect(result.stdout + result.stderr).toContain("noRestrictedImports");
	});

	it("allows PeerJS elsewhere in src/online, for its adapter", () => {
		const result = lintAs(
			"src/online/fixture.ts",
			'import { Peer } from "peerjs";\n\nexport { Peer };\n',
		);
		expect(result.stdout + result.stderr).not.toContain("noRestrictedImports");
	});

	it("passes for the sessions as they are", () => {
		const result = lint(root, ["src/online/session"]);
		expect(result.error).toBeUndefined();
		expect(result.stdout + result.stderr).not.toContain("noRestrictedImports");
		expect(result.status).toBe(0);
	});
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

describe("the Room sessions' dependencies", () => {
	// Sessions may use the engine and the Card data, and nothing else of the
	// app: no UI, no PeerJS, no package at all.
	const sessions = join(root, "src", "online", "session");
	const sources = (readdirSync(sessions, { recursive: true }) as string[])
		.filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))
		.map((path) => join(sessions, path));

	it.each(sources)("%s imports only sessions, the engine and Cards", (file) => {
		const text = readFileSync(file, "utf8");
		expect(outsideImports(file, text, [sessions, engine, cards])).toEqual([]);
	});

	// Every timeout runs on the clock a session is given, so tests can advance
	// it by hand. A call on an object, such as `clock.setTimeout(`, is fine.
	const browserTime =
		/(?<![.\w])(?:(?:window|globalThis|self)\.)?(?:setTimeout|setInterval|clearTimeout|clearInterval|Date\.now|performance\.now)\(/;

	it.each(sources)("%s leaves the browser's timers alone", (file) => {
		expect(readFileSync(file, "utf8")).not.toMatch(browserTime);
	});

	it("catches every way of reaching them", () => {
		for (const call of [
			"setTimeout(run, 1)",
			"window.setInterval(run, 1)",
			"const now = Date.now();",
			"performance.now()",
		])
			expect(call).toMatch(browserTime);
		expect("clock.setTimeout(run, 1)").not.toMatch(browserTime);
	});
});

describe("PeerJS stays on the Room's page", () => {
	// The start menu and `#/versus` load without PeerJS (story 7): only the
	// PeerJS adapter imports it, and the app reaches the adapter only through
	// a dynamic `import()`, so the bundler keeps it in a chunk of its own.
	const src = join(root, "src");
	const adapter = join(src, "online", "peer", "peerNetwork.ts");
	const sources = (readdirSync(src, { recursive: true }) as string[])
		.filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))
		.map((path) => join(src, path));
	const reachesAdapter = (file: string, specifier: string) =>
		specifier.startsWith(".") &&
		resolve(dirname(file), specifier).replace(/\.tsx?$/, "") ===
			adapter.replace(/\.ts$/, "");

	it("is imported by the PeerJS adapter alone", () => {
		const importers = sources.filter((file) =>
			importsOf(readFileSync(file, "utf8")).some((specifier) =>
				/^peerjs(\/|$)/.test(specifier),
			),
		);
		expect(importers.map((file) => relative(root, file))).toEqual([
			join("src", "online", "peer", "peerNetwork.ts"),
		]);
	});

	it("reaches the adapter only through a dynamic import", () => {
		for (const file of sources) {
			const text = readFileSync(file, "utf8");
			const statics = [
				...text.matchAll(
					/\bfrom\s*(["'])([^"']+)\1|^\s*import\s*(["'])([^"']+)\3/gm,
				),
			]
				.map((match) => match[2] ?? match[4] ?? "")
				.filter((specifier) => reachesAdapter(file, specifier));
			expect(statics, relative(root, file)).toEqual([]);
		}
		const dynamic = sources.filter((file) =>
			[...readFileSync(file, "utf8").matchAll(/import\(\s*(["'])([^"']+)\1/g)]
				.map((match) => match[2] as string)
				.some((specifier) => reachesAdapter(file, specifier)),
		);
		expect(dynamic.map((file) => relative(root, file))).toEqual([
			join("src", "router.ts"),
		]);
	});
});
