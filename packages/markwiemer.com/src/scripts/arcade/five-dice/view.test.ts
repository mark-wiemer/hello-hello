/** @file Tests for the Five Dice view model. */
import { describe, expect, it } from "vitest";

import { gameReducer, newGameState, type GameState } from "./game";
import { dieView, PIPS, scoreRowView, statusText } from "./view";

const rolled = (): GameState => gameReducer(newGameState(7), { type: "roll" });

describe("dieView", () => {
  it("describes an unrolled die and disables it", () => {
    expect(dieView(newGameState(7), 0)).toEqual({
      enabled: false,
      held: false,
      label: "Die 1, not rolled",
      pips: [],
    });
  });

  it("describes a rolled die by face", () => {
    const state = rolled();
    const view = dieView(state, 2);
    expect(view.label).toBe(`Die 3, ${state.dice[2]}`);
    expect(view.pips).toEqual(PIPS[state.dice[2]]);
    expect(view.enabled).toBe(true);
  });
});

describe("scoreRowView", () => {
  it("shows an open category as a dash before rolling", () => {
    expect(scoreRowView(newGameState(7), "chance")).toMatchObject({
      enabled: false,
      label: "Chance, open",
      points: "-",
      scored: false,
    });
  });

  it("previews points after a roll", () => {
    const state = rolled();
    const total = state.dice.reduce((a, b) => a + b, 0);
    expect(scoreRowView(state, "chance")).toMatchObject({
      enabled: true,
      label: `Chance, ${total}`,
      points: String(total),
    });
  });

  it("shows a scored category as done", () => {
    const state = gameReducer(rolled(), { category: "chance", type: "score" });
    expect(scoreRowView(state, "chance")).toMatchObject({ enabled: false, scored: true });
  });
});

describe("statusText", () => {
  it("counts turns from 1 to 13", () => {
    expect(statusText(newGameState(7))).toBe("Turn 1 of 13");
  });
});
