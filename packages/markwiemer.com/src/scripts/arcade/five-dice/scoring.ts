/** @file Pure Five Dice scoring: categories, bonuses, the joker rule and totals. */

export const UPPER = ["ones", "twos", "threes", "fours", "fives", "sixes"] as const;
export const LOWER = [
  "threeOfAKind",
  "fourOfAKind",
  "fullHouse",
  "smallStraight",
  "largeStraight",
  "fiveOfAKind",
  "chance",
] as const;
export const CATEGORIES = [...UPPER, ...LOWER];
export type Category = (typeof CATEGORIES)[number];

export const DICE_COUNT = 5;
export const UPPER_BONUS_AT = 63;
export const UPPER_BONUS = 35;
export const FIVE_OF_A_KIND_BONUS = 100;
export const SUPER_BONUS = 150;

export type ScoreCard = {
  scores: Partial<Record<Category, number>>;
  fiveOfAKindBonus: number;
  superBonus: number;
  /** Unused rolls saved for later turns */
  bank: number;
};

export const emptyCard = (): ScoreCard => ({
  bank: 0,
  scores: {},
  superBonus: 0,
  fiveOfAKindBonus: 0,
});

export const isFiveOfAKind = (dice: number[]) => dice.every((die) => die === dice[0]);

/** Points `dice` would earn in every category the rules allow right now. */
export function scoreOptions(
  dice: number[],
  { scores }: ScoreCard,
): Partial<Record<Category, number>> {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  let sum = 0;
  for (const die of dice) {
    counts[die]++;
    sum += die;
  }
  const most = Math.max(...counts);
  let run = 0;
  let longest = 0;
  for (let face = 1; face <= 6; face++) {
    run = counts[face] ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // A five of a kind rolled after its box is filled is a joker
  const joker = most === DICE_COUNT && scores.fiveOfAKind !== undefined;

  const value = (category: Category): number => {
    const upper = UPPER.indexOf(category as (typeof UPPER)[number]);
    if (upper >= 0) return counts[upper + 1] * (upper + 1);
    switch (category) {
      case "threeOfAKind":
        return most >= 3 ? sum : 0;
      case "fourOfAKind":
        return most >= 4 ? sum : 0;
      case "fullHouse":
        return joker || (counts.includes(3) && counts.includes(2)) ? 25 : 0;
      case "smallStraight":
        return joker || longest >= 4 ? 30 : 0;
      case "largeStraight":
        return joker || longest >= 5 ? 40 : 0;
      case "fiveOfAKind":
        return most === DICE_COUNT ? 50 : 0;
      default:
        return sum;
    }
  };

  let open: readonly Category[] = CATEGORIES.filter((category) => scores[category] === undefined);
  if (joker) {
    const matching = UPPER[dice[0] - 1];
    const lower = open.filter((category) => (LOWER as readonly string[]).includes(category));
    if (open.includes(matching)) open = [matching];
    else if (lower.length > 0) open = lower;
  }
  return Object.fromEntries(open.map((category) => [category, value(category)]));
}

export function totals({ scores, superBonus, fiveOfAKindBonus }: ScoreCard) {
  const add = (list: readonly Category[]) =>
    list.reduce((total, category) => total + (scores[category] ?? 0), 0);
  const upper = add(UPPER);
  const bonus = upper >= UPPER_BONUS_AT ? UPPER_BONUS : 0;
  const lower = add(LOWER) + fiveOfAKindBonus + superBonus;
  return { bonus, lower, total: upper + bonus + lower, upper };
}
