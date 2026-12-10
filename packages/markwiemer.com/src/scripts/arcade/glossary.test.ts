/** @file Tests for the Sudoku glossary copy. */
import { expect, it } from "vitest";

import { copy } from "./copy";

const terms = copy.sudoku.glossary.terms.map(({ term }) => term);

it("lists glossary terms in alphabetical order", () => {
  expect(terms).toEqual([...terms].sort((a, b) => a.localeCompare(b)));
});

it("writes glossary terms in lowercase", () => {
  expect(terms.filter((term) => term !== term.toLowerCase())).toEqual([]);
});
