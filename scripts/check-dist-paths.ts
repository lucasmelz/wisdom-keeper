// Run after `npm run build`. Fails when the built site in dist/:
// - references one of its own files from the domain root, which breaks it
//   under a sub-path such as GitHub Pages' /wisdom-keeper/ (catches both a
//   root-absolute path in the app and a Vite `base` that is not relative);
// - would be cached wrongly on Hostinger (see findCachingMistakes).
import { join } from "node:path";
import { findCachingMistakes } from "./siteCaching.ts";
import { findRootAbsolutePathsUnder, listSiteFiles } from "./sitePaths.ts";

const root = join(import.meta.dirname, "..");
const dist = join(root, "dist");
const siteFiles = listSiteFiles(dist);

function failIfAny(problems: string[], heading: string): void {
	if (problems.length === 0) return;
	console.error(heading);
	for (const problem of problems) console.error(`  dist/${problem}`);
	process.exit(1);
}

failIfAny(
	findRootAbsolutePathsUnder(dist, /\.(html|js|css)$/, siteFiles),
	"These root-absolute paths break the site when it is served from a sub-path:",
);
console.log("dist/ references its files only by relative path.");

failIfAny(
	findCachingMistakes(siteFiles, listSiteFiles(join(root, "public"))),
	"The server would cache these files wrongly:",
);
console.log("dist/ has its caching rules, and no public files in hashed/.");
