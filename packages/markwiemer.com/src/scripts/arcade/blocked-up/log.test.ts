/** @file Tests for Blocked Up's activity log. */
import { expect, it } from "vitest";

import { gameReducer, newGameState, type GameAction } from "./game";
import { blockedUpLog } from "./log";

const start = newGameState("easy", 1, {
  blocks: [
    { axis: "horizontal", lane: 2, length: 2, position: 0 },
    { axis: "vertical", lane: 4, length: 3, position: 0 },
  ],
  fewest: 2,
});
const describeAction = (action: GameAction) =>
  blockedUpLog.describe(action, start, gameReducer(start, action));

it("names the block, direction, and distance", () => {
  expect(describeAction({ block: 0, to: 2, type: "slide" })).toBe("Moved heart block right 2");
  expect(describeAction({ block: 1, to: 1, type: "slide" })).toBe("Moved block A down 1");
});

it("describes starting over", () => {
  expect(describeAction({ type: "restart" })).toBe("Started over");
});
