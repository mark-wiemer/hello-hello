/** @file Yahtzee game state and reducer: rolling, holding, scoring and turns. */
import {
  CATEGORIES,
  DICE_COUNT,
  emptyCard,
  isYahtzee,
  scoreOptions,
  YAHTZEE_BONUS,
  type Category,
  type ScoreCard,
} from "./yahtzee";

/** `players` shares one device; `robot` is one person (player 0) against the robot (player 1). */
export type Mode = "players" | "robot";
export const MAX_PLAYERS = 4;

export type GameState = {
  mode: Mode;
  cards: ScoreCard[];
  turn: number;
  dice: number[];
  held: boolean[];
  /** Rolls used this turn, 0 to 3 */
  rolls: number;
  /** Fixes every future roll, so undo can't reroll luck */
  seed: number;
  /** Rolls made in the whole game */
  rollCount: number;
};

export type GameAction =
  { type: "roll" } | { type: "hold"; index: number } | { type: "score"; category: Category };

export function newGameState(mode: Mode, players: number, seed: number): GameState {
  return {
    cards: Array.from({ length: mode === "robot" ? 2 : players }, emptyCard),
    dice: [1, 2, 3, 4, 5],
    held: new Array(DICE_COUNT).fill(false),
    mode,
    rollCount: 0,
    rolls: 0,
    seed,
    turn: 0,
  };
}

/** A die face from 1 to 6, decided by the game's seed, the roll and the die (mulberry32 mix). */
function face(seed: number, roll: number, die: number): number {
  let t = (seed + Math.imul(roll * DICE_COUNT + die + 1, 0x6d2b79f5)) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return 1 + Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * 6);
}

export const isOver = ({ cards }: GameState) =>
  cards.every((card) => CATEGORIES.every((category) => card.scores[category] !== undefined));

export const isRobotTurn = (state: GameState) =>
  state.mode === "robot" && state.turn === 1 && !isOver(state);

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (isOver(state)) return state;
  if (action.type === "roll") {
    if (state.rolls >= 3 || (state.rolls > 0 && state.held.every(Boolean))) return state;
    const dice = state.dice.map((die, i) =>
      state.held[i] ? die : face(state.seed, state.rollCount, i),
    );
    return { ...state, dice, rollCount: state.rollCount + 1, rolls: state.rolls + 1 };
  }
  if (state.rolls === 0) return state;
  if (action.type === "hold") {
    if (state.rolls >= 3) return state;
    const held = state.held.map((value, i) => (i === action.index ? !value : value));
    return { ...state, held };
  }

  const card = state.cards[state.turn];
  const points = scoreOptions(state.dice, card)[action.category];
  if (points === undefined) return state;
  const extra = isYahtzee(state.dice) && card.scores.yahtzee === 50 ? YAHTZEE_BONUS : 0;
  const cards = state.cards.map((other, i) =>
    i === state.turn
      ? {
          scores: { ...card.scores, [action.category]: points },
          yahtzeeBonus: card.yahtzeeBonus + extra,
        }
      : other,
  );
  return {
    ...state,
    cards,
    held: state.held.map(() => false),
    rolls: 0,
    turn: (state.turn + 1) % cards.length,
  };
}
