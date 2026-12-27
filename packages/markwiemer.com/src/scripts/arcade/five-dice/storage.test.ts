/** @file Tests for saving the Five Dice game. */
import { expect, it } from "vitest";

import { memoryStore } from "../store";
import { gameReducer, newGameState } from "./game";
import { loadGame, saveGame, FIVE_DICE_KEY } from "./storage";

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
    store.setItem(FIVE_DICE_KEY, raw);
    expect(loadGame(store)).toBeNull();
  }
});

it("still opens a game saved before names and Super five of a kind", () => {
  const store = memoryStore();
  const current = newGameState("players", 1, 1);
  const added = ["names", "superDie", "superRule", "bankRule"];
  const old = Object.fromEntries(Object.entries(current).filter(([key]) => !added.includes(key)));
  const cards = [{ scores: { chance: 12 }, fiveOfAKindBonus: 0 }];
  store.setItem(FIVE_DICE_KEY, JSON.stringify({ ...old, cards }));
  expect(loadGame(store)).toEqual({ ...current, cards: [{ ...cards[0], bank: 0, superBonus: 0 }] });
});

it("still opens a game saved under the old name", () => {
  const store = memoryStore();
  const current = newGameState("players", 1, 1);
  const cards = [{ bank: 0, scores: { yahtzee: 50 }, superBonus: 0, yahtzeeBonus: 100 }];
  store.setItem("katherines-arcade/yahtzee/v1", JSON.stringify({ ...current, cards }));
  expect(loadGame(store)?.cards[0]).toEqual({
    bank: 0,
    fiveOfAKindBonus: 100,
    scores: { fiveOfAKind: 50 },
    superBonus: 0,
  });
});
