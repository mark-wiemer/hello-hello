/** @file Tests for the check that internal links end in a slash and open a page that exists. */
import { describe, expect, it } from "vitest";

import { findBrokenLinks, findLinksWithoutClosingSlash } from "./check-internal-links.ts";

describe("findLinksWithoutClosingSlash", () => {
  const allowed = [
    "/",
    "/blog/",
    "/glossary/#boxel",
    "/misc/?a=1",
    "#main-content",
    "?a=1",
    "/files/resume.pdf",
    "https://markwiemer.com/luanti/",
    "https://example.com/page",
    "mailto:someone@example.com",
  ];
  it.each(allowed)("allows %s", (href) => {
    expect(findLinksWithoutClosingSlash(`<a href="${href}">x</a>`)).toEqual([]);
  });

  const rejected = [
    "/blog",
    "/software/mocha/v12",
    "/glossary#boxel",
    "/misc?a=1",
    "/games/index.html",
    "https://markwiemer.com/luanti",
    "sibling",
  ];
  it.each(rejected)("rejects %s", (href) => {
    expect(findLinksWithoutClosingSlash(`<a class="x" href="${href}">x</a>`)).toEqual([href]);
  });

  it("reads any quote style and lists each link once", () => {
    const html = `<a href='/a'>x</a><a href=/b>x</a><a\n  href="/a">x</a>`;
    expect(findLinksWithoutClosingSlash(html)).toEqual(["/a", "/b"]);
  });

  it("ignores stylesheets and other non-link elements", () => {
    expect(findLinksWithoutClosingSlash('<link rel="x" href="/blog">')).toEqual([]);
  });
});

describe("findBrokenLinks", () => {
  const BLOG = "/blog/";
  const RESUME = "/files/my resume.pdf";
  const isPublished = (pathname: string) => [BLOG, RESUME].includes(pathname);
  const check = (href: string) => findBrokenLinks(`<a href="${href}">x</a>`, BLOG, isPublished);

  const allowed = [
    BLOG,
    `${BLOG}?a=1#top`,
    `https://markwiemer.com${BLOG}`,
    encodeURI(RESUME),
    "#top",
    "https://example.com/missing/",
    "mailto:someone@example.com",
  ];
  it.each(allowed)("allows %s", (href) => {
    expect(check(href)).toEqual([]);
  });

  const rejected = [
    "/blgo/",
    "/blog/missing/#top",
    "/files/missing.pdf",
    "https://markwiemer.com/missing/",
    "missing/",
  ];
  it.each(rejected)("rejects %s", (href) => {
    expect(check(href)).toEqual([href]);
  });

  it("leaves a page's missing slash to the other check", () => {
    expect(check("/blog")).toEqual([]);
  });
});
