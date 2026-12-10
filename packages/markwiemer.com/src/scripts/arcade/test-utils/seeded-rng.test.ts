/** @file Tests for the test-only seeded random number generator. */
import { expect, it } from "vitest";

import { createRng } from "./seeded-rng";

const sequence = (seed: number) => {
  const rng = createRng(seed);
  return Array.from({ length: 100 }, () => rng());
};

it("repeats the same sequence for the same seed", () => {
  expect(sequence(7)).toEqual(sequence(7));
});

it("returns values in [0, 1)", () => {
  expect(sequence(7).every((v) => v >= 0 && v < 1)).toBe(true);
});
