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

  it("flags conflicts only when the setting is on", () => {
    let state = gameReducer(game(), { index: 2, type: "select" });
    state = gameReducer(state, { digit: 5, type: "input" });
    expect(cellView(state, 2, settings)).toMatchObject({ conflict: true });
    expect(cellView(state, 2, settings).label).toContain("conflict");
    expect(cellView(state, 2, { ...settings, showConflicts: false }).conflict).toBe(false);
  });

  it("shades the selected cell, its peers, and matching digits", () => {
    const state = gameReducer(game(), { index: 0, type: "select" });
    expect(cellView(state, 0, settings).shade).toBe("selected");
    // Another 5 on the board, outside the selected cell's row, column, and box
    const otherFive = parseBoard(PUZZLE).findIndex((value, index) => value === 5 && index > 20);
    expect(cellView(state, otherFive, settings).shade).toBe("sameDigit");
    expect(cellView(state, otherFive, { ...settings, highlightMatches: false }).shade).toBe("none");
    expect(cellView(state, 1, settings).shade).toBe("related");
  });
});

describe("keyToAction", () => {
  it("maps arrows, digits, erase keys, and N", () => {
    expect(keyToAction("ArrowUp")).toEqual({ dCol: 0, dRow: -1, type: "move" });
    expect(keyToAction("7")).toEqual({ digit: 7, type: "input" });
    expect(keyToAction("Backspace")).toEqual({ type: "erase" });
    expect(keyToAction("0")).toEqual({ type: "erase" });
    expect(keyToAction("n")).toEqual({ type: "toggleNotesMode" });
    expect(keyToAction("x")).toBeNull();
  });
});

describe("isDigitUsedUp", () => {
  it("is true only once all nine of a digit are on the board", () => {
    const solved = newGameState(
      { puzzle: parseBoard(SOLUTION), solution: parseBoard(SOLUTION) },
      "easy",
    );
    expect(isDigitUsedUp(solved, 5)).toBe(true);
    expect(isDigitUsedUp(game(), 5)).toBe(false);
  });
});
