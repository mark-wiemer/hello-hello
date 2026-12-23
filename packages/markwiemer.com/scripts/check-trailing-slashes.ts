/**
 * @file Fails when a link to a page on this site doesn't end in a slash.
 * GitHub Pages redirects `/page` to `/page/`, so such links cost an extra request and can break offline use.
 * Checks the built HTML, so it covers links from Markdown, components and data alike.
 */
import { globSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const SITE = "https://markwiemer.com";

/** Matches an `<a>` tag's `href`. The value is in group 1, 2 or 3, depending on its quotes. */
const LINK_PATTERN = /<a\b[^>]*?\shref=(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi;

/** Whether `href`, found on the page at `pagePath`, opens a page on this site without a closing slash. */
function lacksClosingSlash(href: string, pagePath: string): boolean {
  // Same-page links don't request anything
  if (href === "" || href.startsWith("#") || href.startsWith("?")) return false;
  const base = new URL(pagePath, SITE);
  if (!URL.canParse(href, base)) return false;
  const { origin, pathname } = new URL(href, base);
  if (origin !== SITE || pathname.endsWith("/")) return false;
  // Files like `/resume.pdf` have no closing slash, but `/page/index.html` should be `/page/`
  const extension = /\.([a-z][a-z0-9]*)$/i.exec(pathname)?.[1].toLowerCase();
  return extension === undefined || extension === "html";
}

/** Links in `html` that need a closing slash, in order, without repeats. */
export function findLinksWithoutClosingSlash(html: string, pagePath = "/"): string[] {
  const hrefs = [...html.matchAll(LINK_PATTERN)].map((match) => match[1] ?? match[2] ?? match[3]);
  return [...new Set(hrefs)].filter((href) => lacksClosingSlash(href, pagePath));
}

function main() {
  const dist = fileURLToPath(new URL("../dist", import.meta.url));
  const files = globSync("**/*.html", { cwd: dist }).sort();
  if (files.length === 0) {
    console.error("Found no built pages. Run `npm run build` first.");
    process.exitCode = 2;
    return;
  }

  /** Pages that contain each bad link */
  const findings = new Map<string, string[]>();
  for (const file of files) {
    const pagePath = `/${file.replaceAll("\\", "/").replace(/index\.html$/, "")}`;
    for (const href of findLinksWithoutClosingSlash(
      readFileSync(join(dist, file), "utf8"),
      pagePath,
    )) {
      findings.set(href, [...(findings.get(href) ?? []), pagePath]);
    }
  }

  if (findings.size > 0) {
    console.error(
      "End the path of these internal links with a slash, e.g. `/blog/` or `/blog/#top`:",
    );
    for (const [href, pages] of findings) {
      const others = pages.length > 1 ? ` and ${pages.length - 1} more` : "";
      console.error(`  ${href} (on ${pages[0]}${others})`);
    }
    process.exitCode = 1;
    return;
  }
  console.log(`All internal links in ${files.length} built pages end in a slash.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
