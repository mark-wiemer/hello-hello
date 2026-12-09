/** @file Tests for the Five Dice game reducer and seeded rolls. */
import { describe, it, expect } from "vitest";
import {
  DICE_COUNT,
  ROLLS_PER_TURN,
  gameReducer,
  isGameOver,
  newGameState,
  type GameState,
} from "./game";
import { CATEGORIES } from "./scoring";

const roll = (s: GameState) => gameReducer(s, { type: "roll" });
const hold = (s: GameState, index: number) => gameReducer(s, { type: "toggleHold", index });

describe("newGameState", () => {
  it("starts a turn with no dice rolled and an empty card", () => {
    const s = newGameState(42);
    expect(s.dice).toEqual(new Array(DICE_COUNT).fill(0));
    expect(s.held).toEqual(new Array(DICE_COUNT).fill(false));
    expect(s.rollsLeft).toBe(ROLLS_PER_TURN);
    expect(s.card).toEqual({});
  });
});

describe("gameReducer", () => {
  it("rolls every die to a face from 1 to 6", () => {
    const s = roll(newGameState(1));
    expect(s.rollsLeft).toBe(ROLLS_PER_TURN - 1);
    for (const d of s.dice) expect(d).toBeGreaterThanOrEqual(1);
    for (const d of s.dice) expect(d).toBeLessThanOrEqual(6);
  });

  it("gives the same dice for the same seed, so undo cannot re-roll luck", () => {
    const before = hold(roll(newGameState(7)), 0);
    expect(roll(before).dice).toEqual(roll(before).dice);
  });

  it("varies dice between rolls", () => {
    const rolls = new Set<string>();
    let s = newGameState(3);
    for (let turn = 0; turn < 5; turn++) {
      s = roll(s);
      rolls.add(s.dice.join());
      s = gameReducer(s, { type: "score", category: CATEGORIES[turn].id });
    }
    expect(rolls.size).toBeGreaterThan(1);
  });

  it("keeps held dice when rolling", () => {
    let s = roll(newGameState(5));
    const kept = s.dice[2];
    s = roll(hold(s, 2));
    expect(s.dice[2]).toBe(kept);
    expect(s.held[2]).toBe(true);
  });

  it("toggles a hold off again", () => {
    const s = hold(hold(roll(newGameState(5)), 1), 1);
    expect(s.held[1]).toBe(false);
  });

  it("ignores holds before the first roll", () => {
    const s = newGameState(5);
    expect(hold(s, 0)).toBe(s);
  });

  it("allows only three rolls per turn", () => {
    const s = roll(roll(roll(newGameState(9))));
    expect(s.rollsLeft).toBe(0);
    expect(roll(s)).toBe(s);
  });

  it("scores a category and starts the next turn", () => {
    let s = roll(newGameState(11));
    const expected = s.dice.reduce((a, b) => a + b, 0);
    s = gameReducer(hold(s, 0), { type: "score", category: "chance" });
    expect(s.card.chance).toBe(expected);
    expect(s.dice).toEqual(new Array(DICE_COUNT).fill(0));
    expect(s.held).toEqual(new Array(DICE_COUNT).fill(false));
    expect(s.rollsLeft).toBe(ROLLS_PER_TURN);
  });

  it("ignores scoring before rolling or in a filled category", () => {
    const fresh = newGameState(13);
    expect(gameReducer(fresh, { type: "score", category: "ones" })).toBe(fresh);
    const s = roll(gameReducer(roll(fresh), { type: "score", category: "ones" }));
    expect(gameReducer(s, { type: "score", category: "ones" })).toBe(s);
  });

  it("ends the game once every category is filled", () => {
    let s = newGameState(17);
    for (const { id } of CATEGORIES) {
      expect(isGameOver(s)).toBe(false);
      s = gameReducer(roll(s), { type: "score", category: id });
    }
    expect(isGameOver(s)).toBe(true);
    expect(roll(s)).toBe(s);
  });
});
