/**
 * @file Fails when a built page's title isn't unique or doesn't look like `Specific name - markwiemer.com`,
 * or when its icons aren't the site's or don't exist.
 * Browsers ignore missing icons silently, so nothing else would point them out.
 */
import { globSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { SITE_NAME } from "../src/scripts/page-identity.ts";

/** Icons every page links to, all the same emoji */
export const SITE_ICONS = [
  "/favicon.ico",
  "/favicon-32x32.png",
  "/favicon-16x16.png",
  "/apple-touch-icon.png",
];
const TITLE_END = ` - ${SITE_NAME}`;
const LINK_TAG = /<link\b[^>]*>/gi;
const ICON_REL = /\srel="?(?:shortcut |apple-touch-)?icon\b/i;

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
  else if (!title.endsWith(TITLE_END)) {
    problems.push(`title should look like \`Specific name${TITLE_END}\`: ${title}`);
  }
  const icons = (html.match(LINK_TAG) ?? [])
    .filter((tag) => ICON_REL.test(tag))
    .map((tag) => /\shref="?([^"\s>]+)/i.exec(tag)?.[1] ?? "");
  for (const icon of SITE_ICONS) {
    if (!icons.includes(icon)) problems.push(`lacks the site icon: ${icon}`);
    else if (!isPublished(icon)) problems.push(`icon doesn't exist: ${icon}`);
  }
  for (const icon of icons) {
    if (!SITE_ICONS.includes(icon)) problems.push(`has an icon that isn't the site's: ${icon}`);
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
  console.log(`All ${pages.length} built pages have their own title and the site's icons.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
