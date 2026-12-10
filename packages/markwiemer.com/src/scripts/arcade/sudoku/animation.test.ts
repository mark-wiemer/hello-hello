/** @file Tests for which Sudoku changes get an animation. */
import { describe, expect, it } from "vitest";

import { addedNotes, placedCells } from "./animation";
import { gameReducer, newGameState, type GameAction, type GameState } from "./game";
import { parseBoard } from "./sudoku";

const PUZZLE = "53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79";
const SOLUTION =
  "534678912672195348198342567859761423426853791713924856961537284287419635345286179";

function game(): GameState {
  return newGameState({ puzzle: parseBoard(PUZZLE), solution: parseBoard(SOLUTION) }, "easy");
}

/** Applies `actions` to `state` in order. */
function play(state: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce(gameReducer, state);
}

describe("placedCells", () => {
  it("plonks a digit placed in an empty cell", () => {
    const before = play(game(), { index: 2, type: "select" });
    const after = play(before, { digit: 4, type: "input" });
    expect(placedCells(before, after)).toEqual([2]);
  });

  it("plonks a digit that replaces another digit", () => {
    const before = play(game(), { index: 2, type: "select" }, { digit: 4, type: "input" });
    const after = play(before, { digit: 1, type: "input" });
    expect(placedCells(before, after)).toEqual([2]);
  });

  it("skips notes", () => {
    const before = play(game(), { index: 2, type: "select" }, { type: "toggleNotesMode" });
    const after = play(before, { digit: 4, type: "input" });
    expect(placedCells(before, after)).toEqual([]);
  });

  it("skips erasing", () => {
    const before = play(game(), { index: 2, type: "select" }, { digit: 4, type: "input" });
    const after = play(before, { type: "erase" });
    expect(placedCells(before, after)).toEqual([]);
  });

  it("skips a whole new board", () => {
    expect(placedCells(null, game())).toEqual([]);
  });

  it("skips a different puzzle", () => {
    const other = newGameState(
      { puzzle: parseBoard(SOLUTION), solution: parseBoard(SOLUTION) },
      "easy",
    );
    expect(placedCells(game(), other)).toEqual([]);
  });
});

describe("addedNotes", () => {
  /** Game with cell 2 selected and notes mode on. */
  const noting = () => play(game(), { index: 2, type: "select" }, { type: "toggleNotesMode" });

  it("pencils in a new note", () => {
    const before = noting();
    const after = play(before, { digit: 4, type: "input" });
    expect(addedNotes(before, after)).toEqual([{ digit: 4, index: 2 }]);
  });

  it("skips a removed note", () => {
    const before = play(noting(), { digit: 4, type: "input" });
    const after = play(before, { digit: 4, type: "input" });
    expect(addedNotes(before, after)).toEqual([]);
  });

  it("skips notes that were already there", () => {
    const before = play(noting(), { digit: 4, type: "input" });
    const after = play(before, { digit: 1, type: "input" });
    expect(addedNotes(before, after)).toEqual([{ digit: 1, index: 2 }]);
  });

  it("skips a whole new board", () => {
    expect(addedNotes(null, noting())).toEqual([]);
  });
});
