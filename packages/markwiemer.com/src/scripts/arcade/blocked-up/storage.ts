/** @file Saves and loads the Blocked Up level in progress and the next level of each difficulty. */
import { STORE_PREFIX, type KeyValueStore } from "../store";
import type { GameState } from "./game";
import { DIFFICULTIES, type Difficulty } from "./levels";
import { isValidBoard } from "./rules";

/** Storage key for the level in progress. */
export const BLOCKED_UP_KEY = `${STORE_PREFIX}blocked-up/v1`;
/** Storage key for the next level of each difficulty. */
export const PROGRESS_KEY = `${STORE_PREFIX}blocked-up-progress/v1`;

const isCount = (value: unknown, min: number) => Number.isInteger(value) && Number(value) >= min;

function isGameState(value: unknown): value is GameState {
  const state = value as GameState;
  const { blocks, lastMoved, start } = state;
  return (
    DIFFICULTIES.includes(state.difficulty) &&
    isCount(state.level, 1) &&
    isCount(state.fewest, 1) &&
    isCount(state.moves, 0) &&
    isValidBoard(blocks) &&
    (lastMoved === null || (isCount(lastMoved, 0) && lastMoved < blocks.length)) &&
    start.length === blocks.length &&
    isValidBoard(blocks.map((block, i) => ({ ...block, position: start[i] })))
  );
}

export function saveGame(state: GameState, store: KeyValueStore): void {
  store.setItem(BLOCKED_UP_KEY, JSON.stringify(state));
}

/** Loads the saved level, or null when nothing valid is saved. */
export function loadGame(store: KeyValueStore): GameState | null {
  try {
    const parsed: unknown = JSON.parse(store.getItem(BLOCKED_UP_KEY) ?? "null");
    return isGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

type Progress = Partial<Record<Difficulty, number>>;

function loadProgress(store: KeyValueStore): Progress {
  try {
    return (JSON.parse(store.getItem(PROGRESS_KEY) ?? "null") as Progress | null) ?? {};
  } catch {
    return {};
  }
}

/** The first level of `difficulty` the player hasn't won yet, from 1. */
export function loadNextLevel(difficulty: Difficulty, store: KeyValueStore): number {
  const next = loadProgress(store)[difficulty];
  return isCount(next, 1) ? Number(next) : 1;
}

/** Remembers that the player won a level, so the difficulty continues after it. */
export function recordWin(difficulty: Difficulty, level: number, store: KeyValueStore): void {
  const next = Math.max(loadNextLevel(difficulty, store), level + 1);
  store.setItem(PROGRESS_KEY, JSON.stringify({ ...loadProgress(store), [difficulty]: next }));
}
