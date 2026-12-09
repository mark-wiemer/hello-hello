/** @file Five Dice game state and reducer, with seeded rolls so undo and redo are repeatable. */
import { isCardComplete, scoreCategory, type Category, type ScoreCard } from "./scoring";

export const DICE_COUNT = 5;
export const ROLLS_PER_TURN = 3;

export type GameState = {
  /** Fixes every roll of the game, so undoing and rolling again gives the same dice. */
  seed: number;
  /** Rolls made so far this game; picks the next faces from the seed. */
  rollCount: number;
  /** Faces 1 to 6, or 0 before the first roll of a turn. */
  dice: number[];
  held: boolean[];
  rollsLeft: number;
  card: ScoreCard;
};

export type GameAction =
  | { type: "roll" }
  | { type: "toggleHold"; index: number }
  | { type: "score"; category: Category };

const freshTurn = () => ({
  dice: new Array<number>(DICE_COUNT).fill(0),
  held: new Array<boolean>(DICE_COUNT).fill(false),
  rollsLeft: ROLLS_PER_TURN,
});

export const newGameState = (seed: number): GameState => ({
  seed: seed >>> 0,
  rollCount: 0,
  card: {},
  ...freshTurn(),
});

export const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

/**
 * Face for one die of one roll, from a 32-bit integer hash (Murmur3 finalizer).
 * https://github.com/aappleby/smhasher/wiki/MurmurHash3
 */
export function faceFor(seed: number, rollCount: number, die: number): number {
  let h = (seed ^ Math.imul(rollCount, 0x9e3779b1) ^ Math.imul(die + 1, 0x85ebca77)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h = (h ^ (h >>> 16)) >>> 0;
  return (h % 6) + 1;
}

export const isGameOver = (state: GameState) => isCardComplete(state.card);

const hasRolled = (state: GameState) => state.rollsLeft !== ROLLS_PER_TURN;

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (isGameOver(state)) return state;
  switch (action.type) {
    case "roll": {
      if (state.rollsLeft === 0) return state;
      const dice = state.dice.map((d, i) =>
        state.held[i] ? d : faceFor(state.seed, state.rollCount, i),
      );
      return { ...state, dice, rollCount: state.rollCount + 1, rollsLeft: state.rollsLeft - 1 };
    }
    case "toggleHold": {
      if (!hasRolled(state) || action.index < 0 || action.index >= DICE_COUNT) return state;
      const held = state.held.map((h, i) => (i === action.index ? !h : h));
      return { ...state, held };
    }
    case "score": {
      if (!hasRolled(state) || state.card[action.category] !== undefined) return state;
      const card = { ...state.card, [action.category]: scoreCategory(action.category, state.dice) };
      return { ...state, card, ...freshTurn() };
    }
  }
}
