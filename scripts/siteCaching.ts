// How long browsers cache the site's files on Hostinger is set by two
// `.htaccess` files: `index.html` is never cached without a check, and
// everything in `hashed/` is cached for a year.

/**
 * Vite's output folder. Every file Vite writes there has a content hash in its
 * name, so it can be cached for a year (public/hashed/.htaccess).
 */
export const hashedDir = "hashed";

/** The `.htaccess` files that set caching on the server. */
const htaccessFiles = [".htaccess", `${hashedDir}/.htaccess`];

/**
 * What would go wrong with caching on the server, given every file of the
 * built site and every file in `public/`: a missing `.htaccess`, or a public
 * file in `hashed/`, whose name has no content hash, so it would be cached for
 * a year and a change to it would never reach players.
 */
export function findCachingMistakes(
	siteFiles: string[],
	publicFiles: string[],
): string[] {
	const missing = htaccessFiles
		.filter((htaccess) => !siteFiles.includes(htaccess))
		.map((htaccess) => `${htaccess} is missing`);
	const unhashed = siteFiles
		.filter(
			(file) =>
				file.startsWith(`${hashedDir}/`) &&
				!htaccessFiles.includes(file) &&
				publicFiles.includes(file),
		)
		.map(
			(file) => `${file} comes from public/, so its name has no content hash`,
		);
	return [...missing, ...unhashed];
}
