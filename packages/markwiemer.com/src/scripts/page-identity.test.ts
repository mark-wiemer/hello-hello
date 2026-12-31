/** @file Tests for browser tab titles and icons. */
import { expect, it } from "vitest";

import { emojiIcon, SITE_NAME, tabTitle } from "./page-identity";

it("ends tab titles with the site, or the section the page belongs to", () => {
  expect(tabTitle("Blog")).toBe("Blog - markwiemer.com");
  expect(tabTitle("Sudoku", "Katherine's Arcade")).toBe("Sudoku - Katherine's Arcade");
});

it("doesn't repeat the site name on the home page", () => {
  expect(tabTitle(SITE_NAME)).toBe("markwiemer.com");
});

it("draws an emoji as an icon that needs no request", () => {
  const icon = emojiIcon("🧩");
  expect(icon).toMatch(/^data:image\/svg\+xml,[^"<> ]+$/);
  expect(decodeURIComponent(icon)).toContain(">🧩</text>");
});
