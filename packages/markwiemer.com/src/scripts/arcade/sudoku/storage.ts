/**
 * @file Saves and loads the Sudoku game in progress, rejecting corrupt or tampered data.
 */
import { STORE_PREFIX, type KeyValueStore } from "../store";
import type { GameState } from "./game";
import { CELL_COUNT } from "./sudoku";

/** Storage key for the Sudoku game in progress. */
export const SUDOKU_KEY = `${STORE_PREFIX}sudoku/v1`;

const ALL_NOTES = 0b1111111110; // bits 1 to 9

const isCells = (value: unknown, valid: (cell: number) => boolean): value is number[] =>
  Array.isArray(value) &&
  value.length === CELL_COUNT &&
  value.every((cell) => Number.isInteger(cell) && valid(cell));

const isDigit = (cell: number) => cell >= 0 && cell <= 9;
const isNoteMask = (cell: number) => (cell & ~ALL_NOTES) === 0;

function isGameState(value: unknown): value is GameState {
  if (typeof value !== "object" || value === null) return false;
  const state = value as Partial<GameState>;
  const { board, selected } = state;
  return (
    ["easy", "medium", "hard"].includes(state.difficulty as string) &&
    isCells(state.puzzle, isDigit) &&
    isCells(state.solution, isDigit) &&
    isCells(board, isDigit) &&
    isCells(state.notes, isNoteMask) &&
    state.puzzle.every((given, i) => given === 0 || board[i] === given) &&
    (selected === null ||
      (typeof selected === "number" &&
        Number.isInteger(selected) &&
        selected >= 0 &&
        selected < CELL_COUNT)) &&
    typeof state.notesMode === "boolean" &&
    typeof state.won === "boolean"
  );
}

/** Saves the game as JSON. */
export function saveGame(state: GameState, store: KeyValueStore): void {
  store.setItem(SUDOKU_KEY, JSON.stringify(state));
}

/** Loads the saved game, or null when nothing valid is saved. */
export function loadGame(store: KeyValueStore): GameState | null {
  try {
    const raw = store.getItem(SUDOKU_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return isGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
