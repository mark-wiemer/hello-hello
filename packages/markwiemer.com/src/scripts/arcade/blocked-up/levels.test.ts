/** @file Tests for Blocked Up's procedural levels. */
import { describe, expect, it } from "vitest";

import { copy } from "../copy";
import { createLevel, DIFFICULTIES, MOVE_RANGES } from "./levels";
import { HEART, isSolved, isValidBoard } from "./rules";
import { explore } from "./solver";

it("has at least 7 difficulties, each named and harder than the last", () => {
  expect(DIFFICULTIES.length).toBeGreaterThanOrEqual(7);
  DIFFICULTIES.forEach((difficulty, i) => {
    expect(copy.blockedUp.difficulties[difficulty]).toBeTruthy();
    if (i > 0) {
      const easier = MOVE_RANGES[DIFFICULTIES[i - 1]];
      expect(MOVE_RANGES[difficulty].min).toBe(easier.max + 1);
    }
  });
});

describe.each(DIFFICULTIES)("%s", (difficulty) => {
  it("makes valid levels whose fewest moves fit the difficulty", { timeout: 60_000 }, () => {
    const { max, min } = MOVE_RANGES[difficulty];
    for (const number of [1, 2, 3]) {
      const { blocks, fewest } = createLevel(difficulty, number);
      expect(isValidBoard(blocks)).toBe(true);
      expect(isSolved(blocks)).toBe(false);
      expect(blocks[HEART].length).toBe(2);
      expect(explore(blocks)?.distances[0]).toBe(fewest);
      expect(fewest).toBeGreaterThanOrEqual(min);
      expect(fewest).toBeLessThanOrEqual(max);
    }
  });
});

it("makes the same level from the same number, and a new one from the next", () => {
  expect(createLevel("easy", 5)).toEqual(createLevel("easy", 5));
  expect(createLevel("easy", 5)).not.toEqual(createLevel("easy", 6));
});
