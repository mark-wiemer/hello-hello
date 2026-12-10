/** @file Tests for which Sudoku changes get an animation. */
import { describe, expect, it } from "vitest";

import { createRng } from "../test-utils/seeded-rng";
import {
  addedNotes,
  CONFETTI_COLORS,
  confettiPieces,
  justWon,
  placedCells,
  waveStep,
} from "./animation";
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

describe("justWon", () => {
  /** Game one move from done: every cell solved except cell 0, which is selected. */
  const almostWon = () => {
    const solution = parseBoard(SOLUTION);
    const puzzle = [0, ...solution.slice(1)];
    return play(newGameState({ puzzle, solution }, "easy"), { index: 0, type: "select" });
  };

  it("celebrates the move that solves the puzzle", () => {
    const before = almostWon();
    expect(justWon(before, play(before, { digit: 5, type: "input" }))).toBe(true);
  });

  it("skips a move that doesn't solve the puzzle", () => {
    const before = almostWon();
    expect(justWon(before, play(before, { digit: 4, type: "input" }))).toBe(false);
  });

  it("skips redrawing a puzzle that was already won", () => {
    const won = play(almostWon(), { digit: 5, type: "input" });
    expect(justWon(won, play(won, { index: 3, type: "select" }))).toBe(false);
  });

  it("skips opening a won puzzle", () => {
    expect(justWon(null, play(almostWon(), { digit: 5, type: "input" }))).toBe(false);
  });
});

describe("waveStep", () => {
  it("starts the wave in the top left cell", () => {
    expect(waveStep(0)).toBe(0);
  });

  it("ends the wave in the bottom right cell", () => {
    expect(waveStep(80)).toBe(16);
  });

  it("moves the wave diagonally, so row 2, column 1 matches row 1, column 2", () => {
    expect(waveStep(9)).toBe(waveStep(1));
  });
});

describe("confettiPieces", () => {
  const pieces = confettiPieces(40, createRng(1));

  it("makes as many pieces as asked", () => {
    expect(pieces).toHaveLength(40);
  });

  it("spreads pieces across the screen", () => {
    expect(pieces.every((piece) => piece.left >= 0 && piece.left < 100)).toBe(true);
  });

  it("uses only confetti colors", () => {
    expect(pieces.every((piece) => CONFETTI_COLORS.includes(piece.color))).toBe(true);
  });

  it("uses every confetti color", () => {
    expect(new Set(pieces.map((piece) => piece.color)).size).toBe(CONFETTI_COLORS.length);
  });

  it("makes the same pieces from the same seed", () => {
    expect(confettiPieces(40, createRng(1))).toEqual(pieces);
  });
});
