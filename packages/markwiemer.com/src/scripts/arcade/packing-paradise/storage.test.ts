/** @file Tests for saving Packing Paradise. */
import { beforeEach, expect, it } from "vitest";

import { memoryStore, type KeyValueStore } from "../store";
import { newGameState, type GameState } from "./game";
import {
  BEST_KEY,
  loadBest,
  loadGame,
  PACKING_PARADISE_KEY,
  recordScore,
  saveGame,
} from "./storage";

const state: GameState = {
  ...newGameState(5),
  rocks: [{ column: 1, mineral: "slate", row: 1, shape: "boulder", turns: 0 }],
};
let store: KeyValueStore;
beforeEach(() => {
  store = memoryStore();
});

it("round-trips a game", () => {
  saveGame(state, store);
  expect(loadGame(store)).toEqual(state);
});

it("ignores missing or corrupt games", () => {
  expect(loadGame(store)).toBeNull();
  for (const bad of [
    "{nope",
    "{}",
    JSON.stringify({ ...state, hand: [] }),
    JSON.stringify({ ...state, score: -1 }),
    JSON.stringify({ ...state, rocks: [state.rocks[0], state.rocks[0]] }),
  ]) {
    store.setItem(PACKING_PARADISE_KEY, bad);
    expect(loadGame(store)).toBeNull();
  }
});

it("keeps the best score", () => {
  expect(loadBest(store)).toBe(0);
  expect(recordScore(40, store)).toBe(40);
  expect(recordScore(12, store)).toBe(40);
  store.setItem(BEST_KEY, "x");
  expect(loadBest(store)).toBe(0);
});
