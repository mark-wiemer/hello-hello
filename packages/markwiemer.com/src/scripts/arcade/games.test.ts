/** @file Tests for the arcade game registry. */
import { expect, it } from "vitest";

import { GAMES } from "./games";

it("gives every game a unique short URL ending in -katherine", () => {
  const hrefs = GAMES.map((game) => game.href);
  expect(new Set(hrefs).size).toBe(hrefs.length);
  for (const href of hrefs) expect(href).toMatch(/^\/[a-z-]+-katherine\/$/);
});

it("lists games alphabetically", () => {
  const titles = GAMES.map((game) => game.title);
  expect(titles).toEqual(titles.toSorted((a, b) => a.localeCompare(b)));
});
