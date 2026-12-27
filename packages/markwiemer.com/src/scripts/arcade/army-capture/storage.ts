/** @file Saves and loads the Army Capture game in progress, rejecting corrupt data. */
import { STORE_PREFIX, type KeyValueStore } from "../store";
import type { GameState } from "./game";
import { KINDS } from "./rules";

/** Storage key for the Army Capture game in progress. */
export const ARMY_CAPTURE_KEY = `${STORE_PREFIX}army-capture/v1`;

const isSide = (value: unknown) => value === "red" || value === "blue";

function isGameState(value: unknown): value is GameState {
  const state = value as GameState;
  return (
    ["players", "robot"].includes(state.mode) &&
    ["setup", "play", "over"].includes(state.phase) &&
    Array.isArray(state.board) &&
    state.board.length === 100 &&
    state.board.every(
      (piece) =>
        piece === null ||
        (KINDS.includes(piece.kind) && isSide(piece.side) && typeof piece.revealed === "boolean"),
    ) &&
    isSide(state.turn) &&
    (state.winner === null || isSide(state.winner)) &&
    Array.isArray(state.recent.red) &&
    Array.isArray(state.recent.blue) &&
    Number.isInteger(state.moveCount) &&
    Number.isInteger(state.seed)
  );
}

export function saveGame(state: GameState, store: KeyValueStore): void {
  store.setItem(ARMY_CAPTURE_KEY, JSON.stringify(state));
}

/** Loads the saved game, or null when nothing valid is saved. */
export function loadGame(store: KeyValueStore): GameState | null {
  try {
    const parsed: unknown = JSON.parse(store.getItem(ARMY_CAPTURE_KEY) ?? "null");
    return isGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
