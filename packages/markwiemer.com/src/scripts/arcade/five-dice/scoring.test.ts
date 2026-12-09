/** @file Tests for Five Dice scoring and totals. */
import { describe, it, expect } from "vitest";
import {
  CATEGORIES,
  UPPER_BONUS,
  UPPER_BONUS_THRESHOLD,
  isCardComplete,
  scoreCategory,
  totals,
  type Category,
  type ScoreCard,
} from "./scoring";

const cases: [Category, number[], number][] = [
  ["ones", [1, 1, 2, 3, 1], 3],
  ["twos", [2, 2, 2, 5, 6], 6],
  ["threes", [1, 2, 4, 5, 6], 0],
  ["fours", [4, 4, 4, 4, 1], 16],
  ["fives", [5, 1, 5, 2, 3], 10],
  ["sixes", [6, 6, 6, 6, 6], 30],
  ["threeOfAKind", [3, 3, 3, 4, 5], 18],
  ["threeOfAKind", [3, 3, 2, 4, 5], 0],
  ["threeOfAKind", [6, 6, 6, 6, 2], 26],
  ["fourOfAKind", [2, 2, 2, 2, 6], 14],
  ["fourOfAKind", [2, 2, 2, 5, 6], 0],
  ["fourOfAKind", [4, 4, 4, 4, 4], 20],
  ["fullHouse", [2, 2, 3, 3, 3], 25],
  ["fullHouse", [2, 2, 3, 3, 4], 0],
  ["fullHouse", [5, 5, 5, 5, 5], 0],
  ["smallStraight", [1, 2, 3, 4, 6], 30],
  ["smallStraight", [3, 4, 5, 6, 6], 30],
  ["smallStraight", [2, 3, 4, 5, 2], 30],
  ["smallStraight", [1, 2, 3, 5, 6], 0],
  ["largeStraight", [5, 4, 3, 2, 1], 40],
  ["largeStraight", [2, 3, 4, 5, 6], 40],
  ["largeStraight", [1, 2, 3, 4, 6], 0],
  ["fiveOfAKind", [3, 3, 3, 3, 3], 50],
  ["fiveOfAKind", [3, 3, 3, 3, 2], 0],
  ["chance", [1, 2, 3, 4, 6], 16],
];

describe("scoreCategory", () => {
  it.each(cases)("scores %s for %j as %i", (category, dice, expected) => {
    expect(scoreCategory(category, dice)).toBe(expected);
  });

  it("lists 13 categories, upper section first", () => {
    expect(CATEGORIES).toHaveLength(13);
    expect(CATEGORIES.slice(0, 6).every((c) => c.section === "upper")).toBe(true);
    expect(CATEGORIES.slice(6).every((c) => c.section === "lower")).toBe(true);
  });
});

describe("totals", () => {
  it("adds the bonus when the upper section reaches the threshold", () => {
    const card: ScoreCard = { ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 };
    expect(UPPER_BONUS_THRESHOLD).toBe(63);
    expect(totals(card)).toEqual({
      upper: 63,
      bonus: UPPER_BONUS,
      lower: 0,
      grand: 63 + UPPER_BONUS,
    });
  });

  it("gives no bonus below the threshold and counts the lower section", () => {
    const card: ScoreCard = { ones: 2, chance: 20, fiveOfAKind: 50 };
    expect(totals(card)).toEqual({ upper: 2, bonus: 0, lower: 70, grand: 72 });
  });
});

describe("isCardComplete", () => {
  it("is true only when every category is filled, zeros included", () => {
    const full = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0])) as ScoreCard;
    expect(isCardComplete(full)).toBe(true);
    const missing = { ...full };
    delete missing.chance;
    expect(isCardComplete(missing)).toBe(false);
  });
});
