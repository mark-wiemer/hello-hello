/** @file Tests for Five Dice scoring, including bonuses and the joker rule. */
import { describe, expect, it } from "vitest";

import { emptyCard, scoreOptions, totals, type ScoreCard } from "./scoring";

const card = (filled: ScoreCard["scores"] = {}): ScoreCard => ({ ...emptyCard(), scores: filled });

describe("scoreOptions", () => {
  it("scores a full house", () => {
    const options = scoreOptions([2, 2, 3, 3, 3], card());
    expect([options.fullHouse, options.threeOfAKind, options.threes, options.chance]).toEqual([
      25, 13, 9, 13,
    ]);
    expect([options.fourOfAKind, options.smallStraight, options.fiveOfAKind]).toEqual([0, 0, 0]);
  });

  it("scores straights", () => {
    expect(scoreOptions([1, 2, 3, 4, 4], card()).smallStraight).toBe(30);
    expect(scoreOptions([1, 2, 3, 4, 4], card()).largeStraight).toBe(0);
    expect(scoreOptions([6, 5, 4, 3, 2], card()).largeStraight).toBe(40);
  });

  it("omits filled categories", () => {
    expect(scoreOptions([1, 1, 1, 1, 2], card({ ones: 3 })).ones).toBeUndefined();
  });

  it("forces a joker into its open upper category", () => {
    expect(scoreOptions([4, 4, 4, 4, 4], card({ fiveOfAKind: 50 }))).toEqual({ fours: 20 });
  });

  it("lets a joker fill the lower section at full value", () => {
    const options = scoreOptions([4, 4, 4, 4, 4], card({ fours: 12, fiveOfAKind: 0 }));
    expect([options.fullHouse, options.smallStraight, options.largeStraight]).toEqual([25, 30, 40]);
    expect(options.ones).toBeUndefined();
  });

  it("leaves only upper zeros when a joker finds the lower section full", () => {
    const lower = { chance: 1, fourOfAKind: 1, fullHouse: 25, largeStraight: 40 };
    const full = card({ ...lower, fours: 1, smallStraight: 30, threeOfAKind: 1, fiveOfAKind: 50 });
    expect(scoreOptions([4, 4, 4, 4, 4], full)).toEqual({
      fives: 0,
      ones: 0,
      sixes: 0,
      threes: 0,
      twos: 0,
    });
  });
});

describe("totals", () => {
  it("adds the upper bonus at 63 and Five of a kind bonuses", () => {
    const filled = card({ fives: 15, fours: 12, ones: 3, sixes: 18, threes: 9, twos: 6 });
    expect(totals({ ...filled, fiveOfAKindBonus: 100 })).toEqual({
      bonus: 35,
      lower: 100,
      total: 198,
      upper: 63,
    });
  });
});
