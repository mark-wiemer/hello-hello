/** @file Saves and loads the Yahtzee game in progress, rejecting corrupt data. */
import { STORE_PREFIX, type KeyValueStore } from "../store";
import { MAX_PLAYERS, type GameState } from "./game";
import { CATEGORIES, DICE_COUNT } from "./yahtzee";

/** Storage key for the Yahtzee game in progress. */
export const YAHTZEE_KEY = `${STORE_PREFIX}yahtzee/v1`;

const isCount = (value: unknown, max = Number.MAX_SAFE_INTEGER) =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

function isGameState(value: unknown): value is GameState {
  const state = value as GameState;
  const { cards, dice, held } = state;
  return (
    ["players", "robot"].includes(state.mode) &&
    Array.isArray(cards) &&
    cards.length >= 1 &&
    cards.length <= MAX_PLAYERS &&
    (state.mode !== "robot" || cards.length === 2) &&
    cards.every(
      (card) =>
        isCount(card.yahtzeeBonus) &&
        Object.entries(card.scores).every(
          ([category, points]) => (CATEGORIES as string[]).includes(category) && isCount(points),
        ),
    ) &&
    isCount(state.turn, cards.length - 1) &&
    dice.length === DICE_COUNT &&
    dice.every((die) => isCount(die - 1, 5)) &&
    held.length === DICE_COUNT &&
    held.every((keep) => typeof keep === "boolean") &&
    isCount(state.rolls, 3) &&
    isCount(state.rollCount) &&
    Number.isInteger(state.seed)
  );
}

export function saveGame(state: GameState, store: KeyValueStore): void {
  store.setItem(YAHTZEE_KEY, JSON.stringify(state));
}

/** Loads the saved game, or null when nothing valid is saved. */
export function loadGame(store: KeyValueStore): GameState | null {
  try {
    const parsed: unknown = JSON.parse(store.getItem(YAHTZEE_KEY) ?? "null");
    return isGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
