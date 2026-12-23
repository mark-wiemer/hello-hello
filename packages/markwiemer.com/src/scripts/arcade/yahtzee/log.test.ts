/** @file Tests for the Yahtzee activity log. */
import { expect, it } from "vitest";

import { gameReducer, newGameState } from "./game";
import { yahtzeeLog } from "./log";

it("logs human moves only, so undo skips back over the robot's turn", () => {
  const state = newGameState("robot", 2, 1);
  expect(yahtzeeLog.isLogged?.({ type: "roll" }, state)).toBe(true);
  expect(yahtzeeLog.isLogged?.({ type: "roll" }, { ...state, turn: 1 })).toBe(false);
});

it("names the player", () => {
  const before = gameReducer(newGameState("players", 2, 1), { type: "roll" });
  const action = { category: "chance", type: "score" } as const;
  expect(yahtzeeLog.describe(action, before, gameReducer(before, action))).toMatch(
    /^Player 1 scored \d+ in Chance$/,
  );
});
