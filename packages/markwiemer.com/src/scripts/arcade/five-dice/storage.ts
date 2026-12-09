/** @file Saves and loads the Five Dice game in progress, rejecting corrupt or tampered data. */
import { STORE_PREFIX, type KeyValueStore } from "../store";
import { DICE_COUNT, ROLLS_PER_TURN, type GameState } from "./game";
import { CATEGORIES } from "./scoring";

/** Storage key for the Five Dice game in progress. */
export const FIVE_DICE_KEY = `${STORE_PREFIX}five-dice/v1`;

const isNonNegativeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;

function isGameState(value: unknown): value is GameState {
  if (typeof value !== "object" || value === null) return false;
  const state = value as Partial<GameState>;
  const categoryIds = new Set<string>(CATEGORIES.map((c) => c.id));
  return (
    isNonNegativeInteger(state.seed) &&
    state.seed < 2 ** 32 &&
    isNonNegativeInteger(state.rollCount) &&
    Array.isArray(state.dice) &&
    state.dice.length === DICE_COUNT &&
    state.dice.every((face) => isNonNegativeInteger(face) && face <= 6) &&
    Array.isArray(state.held) &&
    state.held.length === DICE_COUNT &&
    state.held.every((held) => typeof held === "boolean") &&
    isNonNegativeInteger(state.rollsLeft) &&
    state.rollsLeft <= ROLLS_PER_TURN &&
    typeof state.card === "object" &&
    state.card !== null &&
    Object.entries(state.card).every(
      ([category, points]) => categoryIds.has(category) && isNonNegativeInteger(points),
    )
  );
}

/** Saves the game as JSON. */
export function saveGame(state: GameState, store: KeyValueStore): void {
  store.setItem(FIVE_DICE_KEY, JSON.stringify(state));
}

/** Loads the saved game, or null when nothing valid is saved. */
export function loadGame(store: KeyValueStore): GameState | null {
  try {
    const raw = store.getItem(FIVE_DICE_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return isGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
