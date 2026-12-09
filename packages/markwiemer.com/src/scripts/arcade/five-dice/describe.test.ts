/** @file Tests for Five Dice activity log text. */
import { it, expect } from "vitest";
import { describeAction } from "./describe";
import { gameReducer, newGameState, type GameAction, type GameState } from "./game";

function step(before: GameState, action: GameAction) {
  const after = gameReducer(before, action);
  return { after, description: describeAction(action, before, after) };
}

const rolled: GameState = { ...newGameState(1), dice: [3, 5, 5, 2, 6], rollsLeft: 2, rollCount: 1 };

it("describes a roll by the dice it shows", () => {
  const { after, description } = step(newGameState(1), { type: "roll" });
  expect(description).toBe(`Rolled ${after.dice.join(", ")}`);
});

it("describes keeping and releasing a die", () => {
  const kept = step(rolled, { type: "toggleHold", index: 1 });
  expect(kept.description).toBe("Kept die 2, showing 5");
  expect(step(kept.after, { type: "toggleHold", index: 1 }).description).toBe(
    "Released die 2, showing 5",
  );
});

it("describes scoring with the points and category name", () => {
  expect(step(rolled, { type: "score", category: "chance" }).description).toBe(
    "Scored 21 in Chance",
  );
  expect(step(rolled, { type: "score", category: "ones" }).description).toBe("Scored 0 in Ones");
});
