/** @file Tests for the Yahtzee game reducer. */
import { describe, expect, it } from "vitest";

import { gameReducer, isOver, newGameState, type GameState } from "./game";
import { CATEGORIES } from "./yahtzee";

const roll = (state: GameState) => gameReducer(state, { type: "roll" });
const start = () => newGameState("players", 2, 7);

describe("gameReducer", () => {
  it("allows three rolls a turn", () => {
    const third = roll(roll(roll(start())));
    expect(third.rolls).toBe(3);
    expect(roll(third)).toBe(third);
  });

  it("keeps held dice", () => {
    const first = roll(start());
    const held = gameReducer(first, { index: 0, type: "hold" });
    expect(roll(held).dice[0]).toBe(first.dice[0]);
  });

  it("rolls the same dice again after an undo, so undo can't reroll luck", () => {
    expect(roll(start()).dice).toEqual(roll(start()).dice);
  });

  it("needs a roll before holding or scoring", () => {
    const state = start();
    expect(gameReducer(state, { index: 0, type: "hold" })).toBe(state);
    expect(gameReducer(state, { category: "chance", type: "score" })).toBe(state);
  });

  it("passes the turn after scoring", () => {
    const next = gameReducer(roll(start()), { category: "chance", type: "score" });
    expect([next.turn, next.rolls]).toEqual([1, 0]);
    expect(next.cards[0].scores.chance).toBeGreaterThan(0);
  });

  it("ends once every category is filled", () => {
    let state = newGameState("players", 1, 1);
    for (let i = 0; i < CATEGORIES.length; i++) {
      state = roll(state);
      const category = CATEGORIES.find(
        (c) => gameReducer(state, { category: c, type: "score" }) !== state,
      );
      state = gameReducer(state, { category: category!, type: "score" });
    }
    expect(isOver(state)).toBe(true);
    expect(roll(state)).toBe(state);
  });
});
