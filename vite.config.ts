import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { hashedDir } from "./scripts/siteCaching.ts";

// https://vite.dev/config/
export default defineConfig({
	base: "./",
	// Hashed output gets its own folder, apart from public/assets/, so the
	// server can cache it for a year (public/hashed/.htaccess).
	build: { assetsDir: hashedDir },
	plugins: [react(), tailwindcss()],
	test: {
		projects: [
			{
				// Pure TypeScript (engine, Cards, Rooms, build scripts): `*.test.ts` in
				// Node, no DOM.
				extends: true,
				test: {
					name: "engine",
					environment: "node",
					include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
				},
			},
			{
				// HTML overlays: `*.test.tsx` in happy-dom with Testing Library and axe.
				// Any test that needs a DOM must be a `.tsx` file.
				extends: true,
				test: {
					name: "ui",
					environment: "happy-dom",
					include: ["src/**/*.test.tsx"],
					setupFiles: ["./src/test/setup-ui.ts"],
					// Some tests wait up to 10 s for a lazy route (three.js) to load
					// on a cold run, so each test may take longer than that.
					testTimeout: 15_000,
				},
			},
		],
	},
});
