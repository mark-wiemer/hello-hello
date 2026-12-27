/**
 * @file Fails when a link to this site doesn't end in a slash, or opens a page or file that doesn't exist.
 * GitHub Pages redirects `/page` to `/page/`, so links without a slash cost an extra request and can break offline use.
 * Checks the built HTML, so it covers links from Markdown, components and data alike.
 */
import { globSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const SITE = "https://markwiemer.com";
const INDEX_FILE = "index.html";

/** Matches an `<a>` tag's `href`. The value is in group 1, 2 or 3, depending on its quotes. */
const LINK_PATTERN = /<a\b[^>]*?\shref=(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi;

/** Links in `html` to other pages or files on this site, in order, without repeats. */
function internalLinks(html: string, pagePath: string): { href: string; pathname: string }[] {
  const base = new URL(pagePath, SITE);
  const hrefs = [...html.matchAll(LINK_PATTERN)].map((match) => match[1] ?? match[2] ?? match[3]);
  return [...new Set(hrefs)].flatMap((href) => {
    // Same-page links don't request anything
    if (href === "" || href.startsWith("#") || href.startsWith("?")) return [];
    if (!URL.canParse(href, base)) return [];
    const { origin, pathname } = new URL(href, base);
    return origin === SITE ? [{ href, pathname }] : [];
  });
}

/** Whether `pathname` is a page's address without its closing slash. */
function lacksClosingSlash(pathname: string): boolean {
  if (pathname.endsWith("/")) return false;
  // Files like `/resume.pdf` have no closing slash, but `/page/index.html` should be `/page/`
  const extension = /\.([a-z][a-z0-9]*)$/i.exec(pathname)?.[1].toLowerCase();
  return extension === undefined || extension === "html";
}

/** Links in `html` that need a closing slash. */
export function findLinksWithoutClosingSlash(html: string, pagePath = "/"): string[] {
  return internalLinks(html, pagePath)
    .filter(({ pathname }) => lacksClosingSlash(pathname))
    .map(({ href }) => href);
}

/** Links in `html` to pages or files that don't exist. `isPublished` takes a decoded path. */
export function findBrokenLinks(
  html: string,
  pagePath: string,
  isPublished: (pathname: string) => boolean,
): string[] {
  return internalLinks(html, pagePath)
    .filter(({ pathname }) => {
      const path = decodeURI(pathname);
      return !isPublished(path) && !(lacksClosingSlash(path) && isPublished(`${path}/`));
    })
    .map(({ href }) => href);
}

/** Pages that contain each bad link. */
type Findings = Map<string, string[]>;

function addFindings(findings: Findings, hrefs: string[], pagePath: string) {
  for (const href of hrefs) findings.set(href, [...(findings.get(href) ?? []), pagePath]);
}

function report(problem: string, findings: Findings) {
  if (findings.size === 0) return;
  console.error(problem);
  for (const [href, pages] of findings) {
    const others = pages.length > 1 ? ` and ${pages.length - 1} more` : "";
    console.error(`  ${href} (on ${pages[0]}${others})`);
  }
  process.exitCode = 1;
}

function main() {
  const dist = fileURLToPath(new URL("../dist", import.meta.url));
  const files = globSync("**/*", { cwd: dist }).map((file) => `/${file.replaceAll("\\", "/")}`);
  const htmlFiles = files.filter((file) => file.endsWith(".html")).sort();
  if (htmlFiles.length === 0) {
    console.error("Found no built pages. Run `npm run build` first.");
    process.exitCode = 2;
    return;
  }

  const toPagePath = (file: string) =>
    file.endsWith(`/${INDEX_FILE}`) ? file.slice(0, -INDEX_FILE.length) : file;
  const published = new Set([...files, ...htmlFiles.map(toPagePath)]);
  // A folder is only a page when it has an index file
  const isPublished = (pathname: string) => published.has(pathname);

  const withoutSlash: Findings = new Map();
  const broken: Findings = new Map();
  for (const file of htmlFiles) {
    const html = readFileSync(join(dist, file), "utf8");
    const pagePath = toPagePath(file);
    addFindings(withoutSlash, findLinksWithoutClosingSlash(html, pagePath), pagePath);
    addFindings(broken, findBrokenLinks(html, pagePath, isPublished), pagePath);
  }

  report(
    "End the path of these internal links with a slash, e.g. `/blog/` or `/blog/#top`:",
    withoutSlash,
  );
  report("These internal links open a page or file that doesn't exist:", broken);
  if (process.exitCode) return;
  console.log(`All internal links in ${htmlFiles.length} built pages work and end in a slash.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
