/** @file Tests for saving Blocked Up. */
import { beforeEach, expect, it } from "vitest";

import { memoryStore, type KeyValueStore } from "../store";
import { newGameState } from "./game";
import {
  BLOCKED_UP_KEY,
  loadGame,
  loadNextLevel,
  PROGRESS_KEY,
  recordWin,
  saveGame,
} from "./storage";

const state = newGameState("easy", 3, {
  blocks: [{ axis: "horizontal", lane: 2, length: 2, position: 1 }],
  fewest: 1,
});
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
    JSON.stringify({ ...state, difficulty: "nope" }),
    JSON.stringify({ ...state, blocks: [] }),
    JSON.stringify({ ...state, start: [9] }),
  ]) {
    store.setItem(BLOCKED_UP_KEY, bad);
    expect(loadGame(store)).toBeNull();
  }
});

it("moves on to the next level of a difficulty after a win", () => {
  expect(loadNextLevel("easy", store)).toBe(1);
  recordWin("easy", 1, store);
  expect(loadNextLevel("easy", store)).toBe(2);
  expect(loadNextLevel("hard", store)).toBe(1);
});

it("never goes back when you replay an earlier win", () => {
  recordWin("easy", 4, store);
  recordWin("easy", 2, store);
  expect(loadNextLevel("easy", store)).toBe(5);
});

it("starts at level 1 when saved progress is corrupt", () => {
  store.setItem(PROGRESS_KEY, '{"easy":"x"}');
  expect(loadNextLevel("easy", store)).toBe(1);
  store.setItem(PROGRESS_KEY, "null");
  recordWin("easy", 1, store);
  expect(loadNextLevel("easy", store)).toBe(2);
});
