/** @file Tests for how each Sudoku cell is shown and read aloud. */
import { describe, expect, it } from "vitest";

import { gameReducer, newGameState, type GameState } from "./game";
import { parseBoard } from "./sudoku";
import { cellView, isDigitUsedUp, keyToAction } from "./view";

const PUZZLE = "53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79";
const SOLUTION =
  "534678912672195348198342567859761423426853791713924856961537284287419635345286179";

function game(): GameState {
  return newGameState({ puzzle: parseBoard(PUZZLE), solution: parseBoard(SOLUTION) }, "easy");
}

const settings = { highlightMatches: true, showConflicts: true };

describe("cellView", () => {
  it("reads a given value first, then box, row, and column", () => {
    expect(cellView(game(), 0, settings).label).toBe("5, given, box 1, row 1, column 1");
  });

  it("reads an empty cell with its notes", () => {
    let state = gameReducer(game(), { index: 2, type: "select" });
    state = gameReducer(state, { type: "toggleNotesMode" });
    state = gameReducer(state, { digit: 4, type: "input" });
    state = gameReducer(state, { digit: 1, type: "input" });
    expect(cellView(state, 2, settings)).toMatchObject({
      label: "Empty, notes 1, 4, box 1, row 1, column 3",
      notes: [1, 4],
      value: 0,
    });
  });

  /** Game with a 5 typed into cell 2, which conflicts with the 5 in cell 0. */
  const conflicting = () => {
    const state = gameReducer(game(), { index: 2, type: "select" });
    return gameReducer(state, { digit: 5, type: "input" });
  };

  it("flags conflicts when the setting is on", () => {
    expect(cellView(conflicting(), 2, settings).conflict).toBe(true);
  });

  it("says conflict in the cell label", () => {
    expect(cellView(conflicting(), 2, settings).label).toContain("conflict");
  });

  it("doesn't flag conflicts when the setting is off", () => {
    expect(cellView(conflicting(), 2, { ...settings, showConflicts: false }).conflict).toBe(false);
  });

  const selectedFirst = () => gameReducer(game(), { index: 0, type: "select" });
  // Another 5 on the board, outside the selected cell's row, column, and box
  const otherFive = parseBoard(PUZZLE).findIndex((value, index) => value === 5 && index > 20);

  it("shades the selected cell", () => {
    expect(cellView(selectedFirst(), 0, settings).shade).toBe("selected");
  });

  it("shades the selected cell's peers", () => {
    expect(cellView(selectedFirst(), 1, settings).shade).toBe("related");
  });

  it("shades matching digits when the setting is on", () => {
    expect(cellView(selectedFirst(), otherFive, settings).shade).toBe("sameDigit");
  });

  it("doesn't shade matching digits when the setting is off", () => {
    const view = cellView(selectedFirst(), otherFive, { ...settings, highlightMatches: false });
    expect(view.shade).toBe("none");
  });
});

describe("keyToAction", () => {
  it.each([
    ["ArrowUp", { dCol: 0, dRow: -1, type: "move" }],
    ["7", { digit: 7, type: "input" }],
    ["Backspace", { type: "erase" }],
    ["0", { type: "erase" }],
    ["n", { type: "toggleNotesMode" }],
    ["x", null],
  ])("maps %s", (key, action) => {
    expect(keyToAction(key)).toEqual(action);
  });
});

describe("isDigitUsedUp", () => {
  it("is true once all nine of a digit are on the board", () => {
    const solved = newGameState(
      { puzzle: parseBoard(SOLUTION), solution: parseBoard(SOLUTION) },
      "easy",
    );
    expect(isDigitUsedUp(solved, 5)).toBe(true);
  });

  it("is false while some of a digit are missing", () => {
    expect(isDigitUsedUp(game(), 5)).toBe(false);
  });
});
