/** @file Tests for the check that every built page has a good title and the site's icons. */
import { describe, expect, it } from "vitest";

import { findIdentityProblems, isRedirect, SITE_ICONS, titleOf } from "./check-page-identity.ts";

const icons = SITE_ICONS.map((path) => `<link rel="icon" href="${path}">`).join("");
const page = (title: string, links = icons) => `<title>${title}</title>${links}`;
const allPublished = () => true;
const NO_NAME = "title should look like `Specific name - markwiemer.com`:";

describe("findIdentityProblems", () => {
  const allowed = [
    page("Home - markwiemer.com"),
    page("Katherine&#39;s Arcade - markwiemer.com"),
    page("AI - what is it? - markwiemer.com"),
  ];
  it.each(allowed)("allows %s", (html) => {
    expect(findIdentityProblems(html, allPublished)).toEqual([]);
  });

  const rejected = [
    [page(""), ["has no title"]],
    [page("Blog"), [`${NO_NAME} Blog`]],
    [page("markwiemer.com"), [`${NO_NAME} markwiemer.com`]],
    [page("Sudoku - Katherine's Arcade"), [`${NO_NAME} Sudoku - Katherine's Arcade`]],
    [page("Blog - markwiemer.com", ""), SITE_ICONS.map((path) => `lacks the site icon: ${path}`)],
    [
      `${page("Blog - markwiemer.com")}<link rel="icon" href="data:image/svg+xml,x">`,
      ["has an icon that isn't the site's: data:image/svg+xml,x"],
    ],
  ] as const;
  it.each(rejected)("rejects %s", (html, problems) => {
    expect(findIdentityProblems(html, allPublished)).toEqual(problems);
  });

  it("rejects icons that don't exist", () => {
    const [missing] = SITE_ICONS;
    expect(findIdentityProblems(page("Blog - markwiemer.com"), (path) => path !== missing)).toEqual(
      [`icon doesn't exist: ${missing}`],
    );
  });
});

it("reads titles with escaped characters", () => {
  expect(titleOf("<title>A &amp; B</title>")).toBe("A & B");
});

it("recognizes redirects, which don't need their own title", () => {
  expect(isRedirect('<meta http-equiv="refresh" content="0;url=/blog/">')).toBe(true);
  expect(isRedirect(page("Blog - markwiemer.com"))).toBe(false);
});
