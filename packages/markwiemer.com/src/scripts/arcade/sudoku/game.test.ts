/** @file Tests for the Sudoku game reducer. */
import { describe, it, expect } from "vitest";
import { gameReducer, hasNote, newGameState, type GameState } from "./game";
import { parseBoard } from "./sudoku";

const puzzle = parseBoard(
  "530070000600195000098000060800060003400803001700020006060000280000419005000080079",
);
const solution = parseBoard(
  "534678912672195348198342567859761423426853791713924856961537284287419635345286179",
);

function start(): GameState {
  return newGameState({ puzzle, solution }, "easy");
}

describe("gameReducer", () => {
  it("selects a cell", () => {
    expect(gameReducer(start(), { type: "select", index: 2 }).selected).toBe(2);
  });

  it("enters a digit in the selected empty cell", () => {
    let state = gameReducer(start(), { type: "select", index: 2 });
    state = gameReducer(state, { type: "input", digit: 4 });
    expect(state.board[2]).toBe(4);
  });

  it("ignores input on a given cell", () => {
    let state = gameReducer(start(), { type: "select", index: 0 });
    state = gameReducer(state, { type: "input", digit: 9 });
    expect(state.board[0]).toBe(5);
  });

  it("ignores input with nothing selected", () => {
    const state = gameReducer(start(), { type: "input", digit: 4 });
    expect(state.board).toEqual(puzzle);
  });

  it("erases a player digit", () => {
    let state = gameReducer(start(), { type: "select", index: 2 });
    state = gameReducer(state, { type: "input", digit: 4 });
    state = gameReducer(state, { type: "erase" });
    expect(state.board[2]).toBe(0);
  });

  it("toggles notes in notes mode instead of entering digits", () => {
    let state = gameReducer(start(), { type: "select", index: 2 });
    state = gameReducer(state, { type: "toggleNotesMode" });
    state = gameReducer(state, { type: "input", digit: 4 });
    expect(state.board[2]).toBe(0);
    expect(hasNote(state.notes[2], 4)).toBe(true);
    state = gameReducer(state, { type: "input", digit: 4 });
    expect(hasNote(state.notes[2], 4)).toBe(false);
  });

  it("clears matching notes from peers when a digit is placed", () => {
    let state = gameReducer(start(), { type: "select", index: 3 });
    state = gameReducer(state, { type: "toggleNotesMode" });
    state = gameReducer(state, { type: "input", digit: 4 });
    state = gameReducer(state, { type: "toggleNotesMode" });
    state = gameReducer(state, { type: "select", index: 2 });
    state = gameReducer(state, { type: "input", digit: 4 });
    expect(hasNote(state.notes[3], 4)).toBe(false);
  });

  it("marks the game won when the board matches a valid solution", () => {
    let state = start();
    solution.forEach((digit, index) => {
      if (puzzle[index] === 0) {
        state = gameReducer(state, { type: "select", index });
        state = gameReducer(state, { type: "input", digit });
      }
    });
    expect(state.won).toBe(true);
  });

  it("ignores input after winning", () => {
    let state: GameState = { ...start(), board: [...solution], won: true, selected: 2 };
    state = gameReducer(state, { type: "erase" });
    expect(state.board[2]).toBe(solution[2]);
  });

  it("moves the selection with arrows and wraps around", () => {
    let state = gameReducer(start(), { type: "select", index: 0 });
    state = gameReducer(state, { type: "move", dRow: 0, dCol: -1 });
    expect(state.selected).toBe(8);
    state = gameReducer(state, { type: "move", dRow: -1, dCol: 0 });
    expect(state.selected).toBe(80);
  });

  it("starts with the puzzle copied, no notes, nothing selected, and digits mode", () => {
    const state = start();
    expect(state.board).toEqual(puzzle);
    expect(state.board).not.toBe(puzzle);
    expect(state.notes.every((mask) => mask === 0)).toBe(true);
    expect(state).toMatchObject({ selected: null, notesMode: false, won: false });
  });

  it("returns the same state when placing the digit a cell already holds", () => {
    let state = gameReducer(start(), { type: "select", index: 2 });
    state = gameReducer(state, { type: "input", digit: 4 });
    expect(gameReducer(state, { type: "input", digit: 4 })).toBe(state);
  });

  it("returns the same state when erasing an empty cell without notes", () => {
    const state = gameReducer(start(), { type: "select", index: 2 });
    expect(gameReducer(state, { type: "erase" })).toBe(state);
  });

  it("erases notes from an empty cell", () => {
    let state = gameReducer(start(), { type: "select", index: 2 });
    state = gameReducer(state, { type: "toggleNotesMode" });
    state = gameReducer(state, { type: "input", digit: 1 });
    state = gameReducer(state, { type: "input", digit: 7 });
    state = gameReducer(state, { type: "erase" });
    expect(state.notes[2]).toBe(0);
  });

  it("never erases a given cell", () => {
    const state = gameReducer(start(), { type: "select", index: 0 });
    expect(gameReducer(state, { type: "erase" })).toBe(state);
  });

  it("ignores notes on a filled cell", () => {
    let state = gameReducer(start(), { type: "select", index: 2 });
    state = gameReducer(state, { type: "input", digit: 4 });
    state = gameReducer(state, { type: "toggleNotesMode" });
    expect(gameReducer(state, { type: "input", digit: 1 })).toBe(state);
  });

  it("replaces a wrong player digit and clears its own notes", () => {
    let state = gameReducer(start(), { type: "select", index: 2 });
    state = gameReducer(state, { type: "input", digit: 9 });
    state = gameReducer(state, { type: "input", digit: 4 });
    expect(state.board[2]).toBe(4);
    expect(state.notes[2]).toBe(0);
  });

  it("keeps notes for other digits on peers", () => {
    let state = gameReducer(start(), { type: "select", index: 3 });
    state = gameReducer(state, { type: "toggleNotesMode" });
    state = gameReducer(state, { type: "input", digit: 4 });
    state = gameReducer(state, { type: "input", digit: 6 });
    state = gameReducer(state, { type: "toggleNotesMode" });
    state = gameReducer(state, { type: "select", index: 2 });
    state = gameReducer(state, { type: "input", digit: 4 });
    expect(hasNote(state.notes[3], 6)).toBe(true);
  });

  it("doesn't win on a full board with conflicts", () => {
    let state = start();
    const wrong = [...solution];
    const blanks = puzzle.flatMap((value, index) => (value === 0 ? [index] : []));
    [wrong[blanks[0]], wrong[blanks[1]]] = [wrong[blanks[1]], wrong[blanks[0]]];
    for (const index of blanks) {
      state = gameReducer(state, { type: "select", index });
      state = gameReducer(state, { type: "input", digit: wrong[index] });
    }
    expect(state.board.every((value) => value !== 0)).toBe(true);
    expect(state.won).toBe(false);
  });

  it("selects the first cell on the first arrow key press", () => {
    expect(gameReducer(start(), { type: "move", dRow: 0, dCol: 1 }).selected).toBe(0);
  });

  it("moves down a row and wraps from the last row to the first", () => {
    let state = gameReducer(start(), { type: "select", index: 76 });
    state = gameReducer(state, { type: "move", dRow: 1, dCol: 0 });
    expect(state.selected).toBe(4);
  });

  it("does not change the state it was given", () => {
    const before = gameReducer(start(), { type: "select", index: 2 });
    const snapshot = JSON.stringify(before);
    gameReducer(before, { type: "input", digit: 4 });
    gameReducer(before, { type: "erase" });
    expect(JSON.stringify(before)).toBe(snapshot);
  });
});

describe("hasNote", () => {
  it("reads each digit's bit", () => {
    const mask = (1 << 1) | (1 << 9);
    expect([1, 2, 9].map((d) => hasNote(mask, d))).toEqual([true, false, true]);
  });
});
