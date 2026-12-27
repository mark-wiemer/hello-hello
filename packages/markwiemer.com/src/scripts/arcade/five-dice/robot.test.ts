/** @file Tests for the Five Dice robot. */
import { describe, expect, it } from "vitest";

import { gameReducer, isOver, newGameState } from "./game";
import { robotAction } from "./robot";
import { totals } from "./scoring";

const rolled = (dice: number[]) => ({ ...newGameState("robot", 2, 1), dice, rolls: 3, turn: 1 });

describe("robotAction", () => {
  it("starts its turn by rolling", () => {
    expect(robotAction({ ...newGameState("robot", 2, 1), turn: 1 })).toEqual({ type: "roll" });
  });

  it("takes a five of a kind", () => {
    expect(robotAction(rolled([6, 6, 6, 6, 6]))).toEqual({
      category: "fiveOfAKind",
      type: "score",
    });
  });

  it("takes a large straight", () => {
    expect(robotAction(rolled([1, 2, 3, 4, 5]))).toEqual({
      category: "largeStraight",
      type: "score",
    });
  });

  it("holds four of a kind before rerolling", () => {
    expect(robotAction({ ...rolled([5, 5, 2, 5, 5]), rolls: 1 })).toEqual({
      index: 0,
      type: "hold",
    });
  });

  it("plays complete games well above random play", () => {
    let sum = 0;
    for (let seed = 1; seed <= 10; seed++) {
      let state = newGameState("players", 1, seed);
      for (let steps = 0; !isOver(state) && steps < 500; steps++) {
        state = gameReducer(state, robotAction(state));
      }
      expect(isOver(state)).toBe(true);
      sum += totals(state.cards[0]).total;
    }
    expect(sum / 10).toBeGreaterThan(180);
  }, 30_000);
});

it("uses banked rolls", () => {
  const state = rolled([1, 1, 2, 3, 5]);
  const cards = state.cards.map((card) => ({ ...card, bank: 2 }));
  expect(robotAction({ ...state, bankRule: true, cards }).type).not.toBe("score");
});
