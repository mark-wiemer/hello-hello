/** @file Tests for saving and loading the Five Dice game in progress. */
import { beforeEach, expect, it } from "vitest";

import { memoryStore, type KeyValueStore } from "../store";
import { gameReducer, newGameState } from "./game";
import { FIVE_DICE_KEY, loadGame, saveGame } from "./storage";

let store: KeyValueStore;
beforeEach(() => {
  store = memoryStore();
});

it("round-trips a game in progress", () => {
  const state = gameReducer(gameReducer(newGameState(9), { type: "roll" }), {
    index: 1,
    type: "toggleHold",
  });
  saveGame(state, store);
  expect(loadGame(store)).toEqual(state);
});

it("returns null when nothing is saved or the data is corrupt", () => {
  expect(loadGame(store)).toBeNull();
  store.setItem(FIVE_DICE_KEY, "{oops");
  expect(loadGame(store)).toBeNull();
});

it.each([
  ["a face above 6", { dice: [7, 1, 1, 1, 1] }],
  ["too few dice", { dice: [1, 1, 1, 1] }],
  ["a non-boolean hold", { held: [1, false, false, false, false] }],
  ["too many rolls left", { rollsLeft: 4 }],
  ["an unknown category", { card: { yahtzee: 50 } }],
  ["a negative score", { card: { chance: -1 } }],
  ["a fractional seed", { seed: 1.5 }],
])("returns null for a saved game with %s", (_, changes) => {
  store.setItem(FIVE_DICE_KEY, JSON.stringify({ ...newGameState(9), ...changes }));
  expect(loadGame(store)).toBeNull();
});
