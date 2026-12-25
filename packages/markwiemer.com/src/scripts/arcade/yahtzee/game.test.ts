/** @file Tests for the Yahtzee game reducer. */
import { describe, expect, it } from "vitest";

import { gameReducer, isOver, newGameState, rollsLeft, type GameState } from "./game";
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

  it("lets you hold and release after the third roll", () => {
    const third = roll(roll(roll(start())));
    const held = gameReducer(third, { index: 2, type: "hold" });
    expect(held.held[2]).toBe(true);
    expect(gameReducer(held, { index: 2, type: "hold" }).held[2]).toBe(false);
  });

  it("moves held dice to the left on a roll, keeping their order", () => {
    const state: GameState = {
      ...roll(start()),
      dice: [1, 2, 3, 4, 5],
      held: [false, true, false, true, false],
    };
    const next = roll(state);
    expect(next.dice.slice(0, 2)).toEqual([2, 4]);
    expect(next.held).toEqual([true, true, false, false, false]);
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

describe("custom names and die colors", () => {
  it("keeps trimmed names", () => {
    const state = newGameState("players", 2, 7, { names: ["  Katherine ", ""] });
    expect(state.names).toEqual(["Katherine", ""]);
  });

  it("keeps each die's color with it when held dice move left", () => {
    const state = { ...roll(start()), held: [false, false, true, false, true] };
    const next = roll(state);
    expect(next.colors).toEqual([2, 4, 0, 1, 3]);
  });
});

describe("Super Yahtzee", () => {
  /** A state whose next roll keeps five 3s, found by trying seeds for the super die */
  const allThrees = (seed: number, superRule: boolean): GameState => ({
    ...newGameState("players", 1, seed, { superRule }),
    dice: [3, 3, 3, 3, 3],
    held: [true, true, true, true, false],
    rolls: 1,
  });
  const results = Array.from({ length: 300 }, (_, seed) => roll(allThrees(seed, true))).filter(
    (state) => state.dice.every((die) => die === 3),
  );

  it("rolls one super die and adds 150 only when it matches", () => {
    expect(results.length).toBeGreaterThan(0);
    for (const state of results) {
      expect(state.cards[0].superBonus).toBe(state.superDie === 3 ? 150 : 0);
    }
    expect(results.some((state) => state.superDie === 3)).toBe(true);
  });

  it("is off unless the game turns it on", () => {
    for (let seed = 0; seed < 50; seed++) expect(roll(allThrees(seed, false)).superDie).toBeNull();
  });
});

describe("banked rolls", () => {
  const banking = () => newGameState("players", 1, 7, { bankRule: true });
  const score = (state: GameState, category: "chance" | "ones") =>
    gameReducer(state, { category, type: "score" });

  it("carries unused rolls to later turns", () => {
    const second = score(roll(banking()), "chance");
    expect(rollsLeft(second)).toBe(5);
    const third = score(roll(second), "ones");
    expect(rollsLeft(third)).toBe(7);
  });

  it("lets you spend the bank", () => {
    let state = score(roll(banking()), "chance");
    for (let i = 0; i < 5; i++) state = roll(state);
    expect([state.rolls, rollsLeft(state)]).toEqual([5, 0]);
    expect(roll(state)).toBe(state);
  });

  it("is off unless the game turns it on", () => {
    expect(rollsLeft(score(roll(start()), "chance"))).toBe(3);
  });
});
