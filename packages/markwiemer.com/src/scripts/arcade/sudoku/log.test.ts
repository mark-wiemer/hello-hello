/** @file Tests for Sudoku activity log text. */
import { it, expect } from "vitest";
import { historyReducer, createHistory } from "../history";
import { gameReducer, newGameState, type GameAction, type GameState } from "./game";
import { SUDOKU_LOG } from "./log";
import { parseBoard } from "./sudoku";

const puzzle = parseBoard(
  "530070000600195000098000060800060003400803001700020006060000280000419005000080079",
);
const solution = parseBoard(
  "534678912672195348198342567859761423426853791713924856961537284287419635345286179",
);

const step = historyReducer<GameState, GameAction>(gameReducer, SUDOKU_LOG);

function play(...actions: GameAction[]) {
  let h = createHistory<GameState, GameAction>(newGameState({ puzzle, solution }, "easy"));
  for (const action of actions) h = step(h, { type: "do", action });
  return h;
}

it("describes placing, noting, and erasing with the cell position", () => {
  const h = play(
    { type: "select", index: 2 },
    { type: "input", digit: 4 },
    { type: "erase" },
    { type: "toggleNotesMode" },
    { type: "input", digit: 1 },
    { type: "input", digit: 1 },
  );
  expect(h.past.map((s) => s.entry.description)).toEqual([
    "Placed 4 in row 1, column 3",
    "Erased row 1, column 3",
    "Added note 1 in row 1, column 3",
    "Removed note 1 in row 1, column 3",
  ]);
});

it("doesn't make selection, movement, or notes mode undoable", () => {
  const h = play(
    { type: "select", index: 2 },
    { type: "move", dRow: 1, dCol: 0 },
    { type: "toggleNotesMode" },
  );
  expect(h.past).toHaveLength(0);
});

it("undoes a placed digit", () => {
  let h = play({ type: "select", index: 2 }, { type: "input", digit: 4 });
  h = step(h, { type: "undo" });
  expect(h.present.board[2]).toBe(0);
});

it("logs nothing for a move that changes nothing", () => {
  const h = play(
    { type: "select", index: 2 },
    { type: "input", digit: 4 },
    { type: "input", digit: 4 },
    { type: "select", index: 0 },
    { type: "input", digit: 9 },
    { type: "select", index: 3 },
    { type: "erase" },
  );
  expect(h.past.map((s) => s.entry.description)).toEqual(["Placed 4 in row 1, column 3"]);
});

it("describes removing a note", () => {
  const h = play(
    { type: "select", index: 2 },
    { type: "toggleNotesMode" },
    { type: "input", digit: 4 },
    { type: "input", digit: 4 },
  );
  expect(h.past.map((s) => s.entry.description)).toEqual([
    "Added note 4 in row 1, column 3",
    "Removed note 4 in row 1, column 3",
  ]);
});

it("undoes a winning move back into play", () => {
  let h = play();
  solution.forEach((digit, index) => {
    if (puzzle[index] !== 0) return;
    h = step(h, { type: "do", action: { type: "select", index } });
    h = step(h, { type: "do", action: { type: "input", digit } });
  });
  expect(h.present.won).toBe(true);
  h = step(h, { type: "undo" });
  expect(h.present.won).toBe(false);
  h = step(h, { type: "redo" });
  expect(h.present.won).toBe(true);
});
