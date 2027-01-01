/** @file Tests for the game glossaries copy. */
import { describe, expect, it } from "vitest";

import { copy } from "./copy";

describe.each(["armyCapture", "blockedUp", "packingParadise", "sudoku", "fiveDice"] as const)(
  "%s glossary",
  (game) => {
    const terms = copy[game].glossary.terms.map(({ term }) => term);

    it("lists glossary terms in alphabetical order", () => {
      expect(terms).toEqual([...terms].sort((a, b) => a.localeCompare(b)));
    });

    it("writes glossary terms in lowercase", () => {
      expect(terms.filter((term) => term !== term.toLowerCase())).toEqual([]);
    });
  },
);
