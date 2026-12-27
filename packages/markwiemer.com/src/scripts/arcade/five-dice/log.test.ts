/** @file Tests for the Five Dice activity log. */
import { expect, it } from "vitest";

import { gameReducer, newGameState } from "./game";
import { fiveDiceLog } from "./log";

it("logs human moves only, so undo skips back over the robot's turn", () => {
  const state = newGameState("robot", 2, 1);
  expect(fiveDiceLog.isLogged?.({ type: "roll" }, state)).toBe(true);
  expect(fiveDiceLog.isLogged?.({ type: "roll" }, { ...state, turn: 1 })).toBe(false);
});

it("names the player", () => {
  const before = gameReducer(newGameState("players", 2, 1), { type: "roll" });
  const action = { category: "chance", type: "score" } as const;
  expect(fiveDiceLog.describe(action, before, gameReducer(before, action))).toMatch(
    /^Player 1 scored \d+ in Chance$/,
  );
});
