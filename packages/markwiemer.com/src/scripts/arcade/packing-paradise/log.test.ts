/** @file Tests for Packing Paradise's activity log. */
import { expect, it } from "vitest";

import { gameReducer, newGameState, poolGoal, type GameAction, type GameState } from "./game";
import { packingParadiseLog } from "./log";

const start: GameState = {
  ...newGameState(1),
  hand: [
    { mineral: "slate", shape: "slab", turns: 0 },
    { mineral: "quartz", shape: "ledge", turns: 0 },
    { mineral: "sandstone", shape: "pebble", turns: 0 },
  ],
};
const describeAction = (action: GameAction, before = start) =>
  packingParadiseLog.describe(action, before, gameReducer(before, action));
const fillTopRow: GameAction = { column: 1, hand: 1, row: 0, type: "pack" };

it("names the rock and where it went", () => {
  expect(describeAction({ column: 2, hand: 0, row: 1, type: "pack" })).toBe(
    "Packed slate slab at row 2, column 3",
  );
});

it("counts rocks the tide carried away", () => {
  expect(describeAction(fillTopRow)).toBe(
    "Packed quartz ledge at row 1, column 2. The tide carried away 1 rock",
  );
});

it("announces the next pool", () => {
  expect(describeAction(fillTopRow, { ...start, carried: poolGoal(0) - 1 })).toBe(
    "Packed quartz ledge at row 1, column 2. On to pool 2!",
  );
});

it("logs tosses but not turns", () => {
  expect(describeAction({ hand: 2, type: "toss" })).toBe("Tossed sandstone pebble");
  expect(packingParadiseLog.isLogged?.({ hand: 0, type: "turn" }, start)).toBe(false);
});
