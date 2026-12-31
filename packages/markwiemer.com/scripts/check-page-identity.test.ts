/** @file Tests for the check that every built page has its own title and working icons. */
import { describe, expect, it } from "vitest";

import { findIdentityProblems, isRedirect, titleOf } from "./check-page-identity.ts";

const ICON = "/favicon.ico";
const isPublished = (pathname: string) => pathname === ICON;
const page = (title: string, icon = ICON) =>
  `<title>${title}</title><link rel="icon" href="${icon}">`;
const check = (html: string) => findIdentityProblems(html, isPublished);

describe("findIdentityProblems", () => {
  const allowed = [
    page("Blog - markwiemer.com"),
    page("markwiemer.com"),
    page("Sudoku - Katherine's Arcade"),
    page("Sudoku - Katherine&#39;s Arcade"),
    page("Snake - markwiemer.com", "data:image/svg+xml,%3Csvg%3E"),
  ];
  it.each(allowed)("allows %s", (html) => {
    expect(check(html)).toEqual([]);
  });

  const rejected = [
    ["<p>Hi</p>", ["has no title", "has no icon"]],
    [page("Blog"), ["title doesn't end in the site or arcade name: Blog"]],
    [page("Blog - markwiemer.com", "/icon.webp"), ["icon doesn't exist: /icon.webp"]],
    [
      `${page("Blog - markwiemer.com")}<link rel="apple-touch-icon" href="/touch.webp">`,
      ["icon doesn't exist: /touch.webp"],
    ],
  ] as const;
  it.each(rejected)("rejects %s", (html, problems) => {
    expect(check(html)).toEqual(problems);
  });
});

it("reads titles with escaped characters", () => {
  expect(titleOf("<title>A &amp; B</title>")).toBe("A & B");
});

it("recognizes redirects, which don't need their own title", () => {
  expect(isRedirect('<meta http-equiv="refresh" content="0;url=/blog/">')).toBe(true);
  expect(isRedirect(page("Blog - markwiemer.com"))).toBe(false);
});
