/**
 * @file Scoring for Five Dice, a single-player game in the family of the
 * traditional dice game Yacht.
 */

import { copy } from "../copy";

export type Category =
  | "ones"
  | "twos"
  | "threes"
  | "fours"
  | "fives"
  | "sixes"
  | "threeOfAKind"
  | "fourOfAKind"
  | "fullHouse"
  | "smallStraight"
  | "largeStraight"
  | "fiveOfAKind"
  | "chance";

export type CategoryInfo = { id: Category; label: string; section: "upper" | "lower" };

/** Score card categories in display order. */
export const CATEGORIES: readonly CategoryInfo[] = [
  { id: "ones", label: copy.fiveDice.categories.ones, section: "upper" },
  { id: "twos", label: copy.fiveDice.categories.twos, section: "upper" },
  { id: "threes", label: copy.fiveDice.categories.threes, section: "upper" },
  { id: "fours", label: copy.fiveDice.categories.fours, section: "upper" },
  { id: "fives", label: copy.fiveDice.categories.fives, section: "upper" },
  { id: "sixes", label: copy.fiveDice.categories.sixes, section: "upper" },
  { id: "threeOfAKind", label: copy.fiveDice.categories.threeOfAKind, section: "lower" },
  { id: "fourOfAKind", label: copy.fiveDice.categories.fourOfAKind, section: "lower" },
  { id: "fullHouse", label: copy.fiveDice.categories.fullHouse, section: "lower" },
  { id: "smallStraight", label: copy.fiveDice.categories.smallStraight, section: "lower" },
  { id: "largeStraight", label: copy.fiveDice.categories.largeStraight, section: "lower" },
  { id: "fiveOfAKind", label: copy.fiveDice.categories.fiveOfAKind, section: "lower" },
  { id: "chance", label: copy.fiveDice.categories.chance, section: "lower" },
];

/** Filled categories only. A zero means the category was scratched. */
export type ScoreCard = Partial<Record<Category, number>>;

export const UPPER_BONUS_THRESHOLD = 63;
export const UPPER_BONUS = 35;

const FACE_OF: Partial<Record<Category, number>> = {
  ones: 1,
  twos: 2,
  threes: 3,
  fours: 4,
  fives: 5,
  sixes: 6,
};

const sum = (dice: readonly number[]) => dice.reduce((a, b) => a + b, 0);

/** Count of each face, indexed 1 to 6. */
function faceCounts(dice: readonly number[]): number[] {
  const counts = new Array(7).fill(0);
  for (const d of dice) counts[d]++;
  return counts;
}

function longestRun(counts: number[]): number {
  let best = 0;
  let run = 0;
  for (let face = 1; face <= 6; face++) {
    run = counts[face] > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Points the given dice would score in a category. */
export function scoreCategory(category: Category, dice: readonly number[]): number {
  const face = FACE_OF[category];
  if (face !== undefined) return dice.filter((d) => d === face).length * face;

  const counts = faceCounts(dice);
  const most = Math.max(...counts);
  switch (category) {
    case "threeOfAKind":
      return most >= 3 ? sum(dice) : 0;
    case "fourOfAKind":
      return most >= 4 ? sum(dice) : 0;
    case "fullHouse":
      return counts.includes(3) && counts.includes(2) ? 25 : 0;
    case "smallStraight":
      return longestRun(counts) >= 4 ? 30 : 0;
    case "largeStraight":
      return longestRun(counts) === 5 ? 40 : 0;
    case "fiveOfAKind":
      return most === 5 ? 50 : 0;
    case "chance":
      return sum(dice);
    default:
      return 0;
  }
}

export function totals(card: ScoreCard) {
  let upper = 0;
  let lower = 0;
  for (const { id, section } of CATEGORIES) {
    const points = card[id] ?? 0;
    if (section === "upper") upper += points;
    else lower += points;
  }
  const bonus = upper >= UPPER_BONUS_THRESHOLD ? UPPER_BONUS : 0;
  return { upper, bonus, lower, grand: upper + bonus + lower };
}

export const isCardComplete = (card: ScoreCard) =>
  CATEGORIES.every(({ id }) => card[id] !== undefined);
