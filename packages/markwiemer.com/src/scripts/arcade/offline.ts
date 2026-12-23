/**
 * @file Lists the pages and files Katherine's Arcade needs offline,
 * so any arcade page can fetch them once and let the service worker cache them.
 */
import { PATHS } from "../paths";
import { GAMES } from "./games";

/** Every arcade page, home page first. */
export const ARCADE_PAGES = [PATHS.arcade, ...GAMES.map((game) => game.href)];

/**
 * Matches `<script ... src="/path">` and `<link ... href="/path">` with a site-relative path.
 * Group 1 is the path. Paths must start with a single `/`, so other sites (`https:`, `//`) are skipped.
 */
const ASSET_PATTERN = /<(?:script|link)\b[^>]*?\s(?:src|href)="(\/(?!\/)[^"]*)"/g;

/** Site-relative script, stylesheet, icon and manifest paths in `html`, in order, without repeats. */
export function assetUrls(html: string): string[] {
  return [...new Set([...html.matchAll(ASSET_PATTERN)].map((match) => match[1]))];
}

/**
 * Matches the path in `from"./x.js"` or `import"../x.js"`, with or without spaces or quotes style.
 * Group 1 is a relative path starting with `./` or `../`; bare and absolute URLs are skipped.
 */
const IMPORT_PATTERN = /(?:\bfrom|\bimport)\s*["'](\.{1,2}\/[^"']+)["']/g;

/** Site-relative paths of the modules `js` imports, resolved against `moduleUrl`. */
export function moduleImports(js: string, moduleUrl: string): string[] {
  const base = new URL(moduleUrl, "https://site.invalid");
  return [...js.matchAll(IMPORT_PATTERN)].map((match) => new URL(match[1], base).pathname);
}
