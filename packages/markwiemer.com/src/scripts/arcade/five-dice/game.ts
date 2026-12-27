/** @file Five Dice game state and reducer: rolling, holding, scoring and turns. */
import {
  CATEGORIES,
  DICE_COUNT,
  emptyCard,
  isFiveOfAKind,
  scoreOptions,
  SUPER_BONUS,
  FIVE_OF_A_KIND_BONUS,
  type Category,
  type ScoreCard,
} from "./scoring";

/** `players` shares one device; `robot` is one person (player 0) against the robot (player 1). */
export type Mode = "players" | "robot";
export const MAX_PLAYERS = 4;
export const MAX_NAME_LENGTH = 12;

export type GameState = {
  mode: Mode;
  cards: ScoreCard[];
  turn: number;
  /** Custom player names; empty means the default name */
  names: string[];
  /** Whether this game plays with Super five of a kind */
  superRule: boolean;
  /** Whether unused rolls carry over to the player's later turns */
  bankRule: boolean;
  /** This turn's super die, or null before a five of a kind */
  superDie: number | null;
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

export function newGameState(
  mode: Mode,
  players: number,
  seed: number,
  {
    names = [],
    superRule = false,
    bankRule = false,
  }: { names?: string[]; superRule?: boolean; bankRule?: boolean } = {},
): GameState {
  return {
    names: names.map((name) => name.trim().slice(0, MAX_NAME_LENGTH)),
    superDie: null,
    superRule,
    bankRule,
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

/** Rolls the current player may still make: three, plus any banked. */
export const rollsLeft = ({ cards, rolls, turn }: GameState) => 3 + cards[turn].bank - rolls;

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (isOver(state)) return state;
  if (action.type === "roll") {
    if (rollsLeft(state) <= 0 || (state.rolls > 0 && state.held.every(Boolean))) return state;
    // Held dice move to the left in their current order; the rest are rolled after them
    const kept = state.dice.filter((_, i) => state.held[i]);
    const dice = state.dice.map((_, i) =>
      i < kept.length ? kept[i] : face(state.seed, state.rollCount, i),
    );
    const held = dice.map((_, i) => i < kept.length);
    let { cards, superDie } = state;
    // One super die per turn, decided by the seed like every other die
    if (state.superRule && superDie === null && isFiveOfAKind(dice)) {
      superDie = face(state.seed, state.rollCount, DICE_COUNT);
      if (superDie === dice[0]) {
        cards = cards.map((card, i) =>
          i === state.turn ? { ...card, superBonus: card.superBonus + SUPER_BONUS } : card,
        );
      }
    }
    return {
      ...state,
      cards,
      dice,
      held,
      rollCount: state.rollCount + 1,
      rolls: state.rolls + 1,
      superDie,
    };
  }
  if (state.rolls === 0) return state;
  if (action.type === "hold") {
    const held = state.held.map((value, i) => (i === action.index ? !value : value));
    return { ...state, held };
  }

  const card = state.cards[state.turn];
  const points = scoreOptions(state.dice, card)[action.category];
  if (points === undefined) return state;
  const extra =
    isFiveOfAKind(state.dice) && card.scores.fiveOfAKind === 50 ? FIVE_OF_A_KIND_BONUS : 0;
  const cards = state.cards.map((other, i) =>
    i === state.turn
      ? {
          ...card,
          bank: state.bankRule ? rollsLeft(state) : 0,
          scores: { ...card.scores, [action.category]: points },
          fiveOfAKindBonus: card.fiveOfAKindBonus + extra,
        }
      : other,
  );
  return {
    ...state,
    cards,
    held: state.held.map(() => false),
    rolls: 0,
    superDie: null,
    turn: (state.turn + 1) % cards.length,
  };
}
