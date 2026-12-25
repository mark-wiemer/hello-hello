/** @file Tests for saving the Yahtzee game. */
import { expect, it } from "vitest";

import { memoryStore } from "../store";
import { gameReducer, newGameState } from "./game";
import { loadGame, saveGame, YAHTZEE_KEY } from "./storage";

it("round-trips a game", () => {
  const store = memoryStore();
  const state = gameReducer(newGameState("robot", 2, 3), { type: "roll" });
  saveGame(state, store);
  expect(loadGame(store)).toEqual(state);
});

it("rejects missing or tampered data", () => {
  const store = memoryStore();
  expect(loadGame(store)).toBeNull();
  for (const raw of ["{", "null", JSON.stringify({ ...newGameState("players", 1, 1), turn: 4 })]) {
    store.setItem(YAHTZEE_KEY, raw);
    expect(loadGame(store)).toBeNull();
  }
});

it("still opens a game saved before names, colors and Super Yahtzee", () => {
  const store = memoryStore();
  const current = newGameState("players", 1, 1);
  const added = ["colors", "names", "superDie", "superRule", "bankRule"];
  const old = Object.fromEntries(Object.entries(current).filter(([key]) => !added.includes(key)));
  const cards = [{ scores: { chance: 12 }, yahtzeeBonus: 0 }];
  store.setItem(YAHTZEE_KEY, JSON.stringify({ ...old, cards }));
  expect(loadGame(store)).toEqual({ ...current, cards: [{ ...cards[0], bank: 0, superBonus: 0 }] });
});
