/** @file Tests for the check that internal links end in a slash. */
import { describe, expect, it } from "vitest";

import { findLinksWithoutClosingSlash } from "./check-trailing-slashes.ts";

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
