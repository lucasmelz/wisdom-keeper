import { describe, expect, it } from "vitest";
import { findCachingMistakes } from "./siteCaching.ts";

describe("findCachingMistakes", () => {
	const publicFiles = [
		".htaccess",
		"hashed/.htaccess",
		"phi.svg",
		"assets/sounds/victory.mp3",
	];

	it("flags a public file in hashed/, whose name has no content hash, since it would be cached for a year", () => {
		const siteFiles = [
			".htaccess",
			"index.html",
			"hashed/.htaccess",
			"hashed/index-B2f3Y0EV.js",
			"hashed/my-favorite.mp3",
		];

		expect(
			findCachingMistakes(siteFiles, [
				...publicFiles,
				"hashed/my-favorite.mp3",
			]),
		).toEqual([
			"hashed/my-favorite.mp3 comes from public/, so its name has no content hash",
		]);
	});

	it("flags a missing .htaccess, without which index.html or the hashed files get the server's default caching", () => {
		const siteFiles = ["index.html", "hashed/index-B2f3Y0EV.js"];

		expect(findCachingMistakes(siteFiles, publicFiles)).toEqual([
			".htaccess is missing",
			"hashed/.htaccess is missing",
		]);
	});

	it("accepts a correct build", () => {
		const siteFiles = [
			".htaccess",
			"index.html",
			"phi.svg",
			"assets/sounds/victory.mp3",
			"hashed/.htaccess",
			"hashed/index-B2f3Y0EV.js",
			"hashed/dm-sans-latin-wght-normal-Xz1IZZA0.woff2",
		];

		expect(findCachingMistakes(siteFiles, publicFiles)).toEqual([]);
	});
});
