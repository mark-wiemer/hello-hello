/** @file Pure view model for the Five Dice page: dice, score card rows and turn status. */
import { copy } from "../copy";
import { DICE_COUNT, isGameOver, ROLLS_PER_TURN, type GameState } from "./game";
import { CATEGORIES, scoreCategory, totals, type Category } from "./scoring";

const text = copy.fiveDice;

/** Pip positions on a 3 by 3 grid, numbered 0 to 8 left to right, top to bottom. */
export const PIPS: Record<number, number[]> = {
  0: [],
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const hasRolled = (state: GameState) => state.rollsLeft !== ROLLS_PER_TURN;

/** What one die shows and whether it can be kept. */
export type DieView = { label: string; pips: number[]; held: boolean; enabled: boolean };

/** View of die `index` (0 to 4). */
export function dieView(state: GameState, index: number): DieView {
  const face = state.dice[index];
  return {
    enabled: hasRolled(state) && !isGameOver(state),
    held: state.held[index],
    label: face === 0 ? text.dieNotRolled(index + 1) : text.die(index + 1, face),
    pips: PIPS[face],
  };
}

/** One score card row: its visible points, accessible name and whether it can be scored now. */
export type ScoreRowView = { label: string; points: string; enabled: boolean; scored: boolean };

/** View of the score card row for `category`. */
export function scoreRowView(state: GameState, category: Category): ScoreRowView {
  const info = CATEGORIES.find((c) => c.id === category);
  const name = info?.label ?? category;
  const scored = state.card[category];
  if (scored !== undefined) {
    return {
      enabled: false,
      label: text.scored(name, scored),
      points: String(scored),
      scored: true,
    };
  }
  if (!hasRolled(state) || isGameOver(state)) {
    return { enabled: false, label: text.open(name), points: text.noPoints, scored: false };
  }
  const preview = scoreCategory(category, state.dice);
  return {
    enabled: true,
    label: text.preview(name, preview),
    points: String(preview),
    scored: false,
  };
}

/** `Turn 3 of 13`, or the final score once the card is full. */
export function statusText(state: GameState): string {
  if (isGameOver(state)) return text.gameOver(totals(state.card).grand);
  return text.turn(Object.keys(state.card).length + 1, CATEGORIES.length);
}

/** Die indices, for building the dice row. */
export const DIE_INDICES = Array.from({ length: DICE_COUNT }, (_, i) => i);
