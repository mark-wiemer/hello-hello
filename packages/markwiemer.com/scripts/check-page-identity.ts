/**
 * @file Fails when a built page has no title, shares one with another page, or links to an icon that doesn't exist.
 * Browsers ignore missing icons silently, so nothing else would point them out.
 */
import { globSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { copy } from "../src/scripts/arcade/copy.ts";
import { SITE_NAME } from "../src/scripts/page-identity.ts";

/** What every tab title ends with */
const SECTIONS = [SITE_NAME, copy.app.title];
const LINK_TAG = /<link\b[^>]*>/gi;
/** Matches `rel` values that name a file a browser shows for the page: icons and the manifest */
const ICON_REL = /\srel="?(?:(?:shortcut |apple-touch-)?icon|manifest)\b/i;

const unescape = (text: string) =>
  text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

export const titleOf = (html: string) =>
  unescape(/<title>([^<]*)<\/title>/i.exec(html)?.[1].trim() ?? "");

export const isRedirect = (html: string) => /<meta http-equiv="?refresh/i.test(html);

/** Everything wrong with a page's title and icons. `isPublished` takes a site path. */
export function findIdentityProblems(
  html: string,
  isPublished: (pathname: string) => boolean,
): string[] {
  const problems: string[] = [];
  const title = titleOf(html);
  if (!title) problems.push("has no title");
  else if (!SECTIONS.some((name) => title === name || title.endsWith(` - ${name}`))) {
    problems.push(`title doesn't end in the site or arcade name: ${title}`);
  }
  const icons = (html.match(LINK_TAG) ?? [])
    .filter((tag) => ICON_REL.test(tag))
    .map((tag) => /\shref="?([^"\s>]+)/i.exec(tag)?.[1] ?? "");
  if (icons.length === 0) problems.push("has no icon");
  for (const icon of icons) {
    if (!icon.startsWith("data:") && !isPublished(icon))
      problems.push(`icon doesn't exist: ${icon}`);
  }
  return problems;
}

function main() {
  const dist = fileURLToPath(new URL("../dist", import.meta.url));
  const files = globSync("**/*", { cwd: dist }).map((file) => `/${file.replaceAll("\\", "/")}`);
  const published = new Set(files);
  const pages = files
    .filter((file) => file.endsWith(".html"))
    .sort()
    .map((file) => ({ file, html: readFileSync(join(dist, file), "utf8") }))
    .filter(({ html }) => !isRedirect(html));
  if (pages.length === 0) {
    console.error("Found no built pages. Run `npm run build` first.");
    process.exitCode = 2;
    return;
  }

  const firstWithTitle = new Map<string, string>();
  for (const { file, html } of pages) {
    const problems = findIdentityProblems(html, (pathname) => published.has(pathname));
    const title = titleOf(html);
    const other = firstWithTitle.get(title);
    if (title && other) problems.push(`has the same title as ${other}: ${title}`);
    else firstWithTitle.set(title, file);
    for (const problem of problems) console.error(`${file} ${problem}`);
    if (problems.length > 0) process.exitCode = 1;
  }
  if (process.exitCode) return;
  console.log(`All ${pages.length} built pages have their own title and working icons.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
