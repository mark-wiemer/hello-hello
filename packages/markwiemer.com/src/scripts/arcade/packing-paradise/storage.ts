/** @file Saves and loads the Packing Paradise game in progress and the best score. */
import { STORE_PREFIX, type KeyValueStore } from "../store";
import { HAND_SIZE, poolGoal, type GameState } from "./game";
import { fits, MINERALS, SHAPE_NAMES, TURNS, type Rock } from "./rules";

/** Storage key for the game in progress. */
export const PACKING_PARADISE_KEY = `${STORE_PREFIX}packing-paradise/v1`;
/** Storage key for the best score. */
export const BEST_KEY = `${STORE_PREFIX}packing-paradise-best/v1`;

const isCount = (value: unknown) => Number.isInteger(value) && Number(value) >= 0;

const isRock = ({ mineral, shape, turns }: Rock) =>
  MINERALS.includes(mineral) && SHAPE_NAMES.includes(shape) && isCount(turns) && turns < TURNS;

function isGameState(value: unknown): value is GameState {
  const { carried, drawn, hand, pool, rocks, score, seed, tosses } = value as GameState;
  return (
    [carried, drawn, pool, score, seed, tosses].every(isCount) &&
    carried < poolGoal(pool) &&
    hand.length === HAND_SIZE &&
    hand.every(isRock) &&
    rocks.every((rock, i) => isRock(rock) && fits(pool, rocks.slice(0, i), rock))
  );
}

export function saveGame(state: GameState, store: KeyValueStore): void {
  store.setItem(PACKING_PARADISE_KEY, JSON.stringify(state));
}

/** Loads the saved game, or null when nothing valid is saved. */
export function loadGame(store: KeyValueStore): GameState | null {
  try {
    const parsed: unknown = JSON.parse(store.getItem(PACKING_PARADISE_KEY) ?? "null");
    return isGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function loadBest(store: KeyValueStore): number {
  const best = Number(store.getItem(BEST_KEY));
  return isCount(best) ? best : 0;
}

/** Remembers a score if it beats the best one, and returns the best. */
export function recordScore(score: number, store: KeyValueStore): number {
  const best = Math.max(score, loadBest(store));
  store.setItem(BEST_KEY, String(best));
  return best;
}
