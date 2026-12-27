/**
 * @file The robot player. It weighs every way to hold the dice by the average value
 * of one more roll (a one-roll expectimax), then picks the category worth the most.
 */
import { rollsLeft, type GameAction, type GameState } from "./game";
import {
  isFiveOfAKind,
  scoreOptions,
  UPPER,
  UPPER_BONUS,
  UPPER_BONUS_AT,
  FIVE_OF_A_KIND_BONUS,
  type Category,
  type ScoreCard,
} from "./scoring";

/** Roughly what each category earns in good play; scoring below this wastes the box. */
const PAR: Record<Category, number> = {
  chance: 22,
  fives: 15,
  fourOfAKind: 15,
  fours: 12,
  fullHouse: 19,
  largeStraight: 28,
  ones: 2,
  sixes: 18,
  smallStraight: 26,
  threeOfAKind: 22,
  threes: 9,
  twos: 5,
  fiveOfAKind: 14,
};

/** The most valuable category for `dice`, and its value compared with par. */
function best(dice: number[], card: ScoreCard): { category: Category; value: number } {
  const extra = isFiveOfAKind(dice) && card.scores.fiveOfAKind === 50 ? FIVE_OF_A_KIND_BONUS : 0;
  const upperSoFar = UPPER.reduce((sum, c) => sum + (card.scores[c] ?? 0), 0);
  let result = { category: "chance" as Category, value: -Infinity };
  for (const [name, points] of Object.entries(scoreOptions(dice, card))) {
    const category = name as Category;
    const face = UPPER.indexOf(category as (typeof UPPER)[number]) + 1;
    // Three of each face reaches the upper bonus, so reward or penalize the difference
    const bonus =
      face > 0 && upperSoFar < UPPER_BONUS_AT
        ? (points - 3 * face) * (UPPER_BONUS / UPPER_BONUS_AT) * 2
        : 0;
    const value = points + extra + bonus - PAR[category];
    if (value > result.value) result = { category, value };
  }
  return result;
}

/** Which dice to keep, as true per die. */
function bestHold(dice: number[], card: ScoreCard): boolean[] {
  const memo = new Map<string, number>();
  const valueOf = (roll: number[]) => {
    const key = [...roll].sort().join("");
    let value = memo.get(key);
    if (value === undefined) memo.set(key, (value = best(roll, card).value));
    return value;
  };
  let choice = { held: dice.map(() => true), value: valueOf(dice) };
  for (let mask = 0; mask < 31; mask++) {
    const held = dice.map((_, i) => (mask & (1 << i)) !== 0);
    let rolls = [dice.filter((_, i) => held[i])];
    for (let i = rolls[0].length; i < dice.length; i++) {
      rolls = rolls.flatMap((roll) => [1, 2, 3, 4, 5, 6].map((die) => [...roll, die]));
    }
    const value = rolls.reduce((sum, roll) => sum + valueOf(roll), 0) / rolls.length;
    if (value > choice.value) choice = { held, value };
  }
  return choice.held;
}

/** The robot's next single step: roll, hold or release one die, or score. */
export function robotAction(state: GameState): GameAction {
  if (state.rolls === 0) return { type: "roll" };
  const card = state.cards[state.turn];
  if (rollsLeft(state) > 0) {
    const held = bestHold(state.dice, card);
    if (!held.every(Boolean)) {
      const index = held.findIndex((keep, i) => keep !== state.held[i]);
      return index < 0 ? { type: "roll" } : { index, type: "hold" };
    }
  }
  return { category: best(state.dice, card).category, type: "score" };
}
