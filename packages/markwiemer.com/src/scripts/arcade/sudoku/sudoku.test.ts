/** @file Tests for the Sudoku solver and puzzle generator. */
import { describe, it, expect } from "vitest";
import {
  BOARD_SIZE,
  CELL_COUNT,
  countSolutions,
  createRng,
  DIFFICULTY_CLUES,
  findConflicts,
  generatePuzzle,
  isSolved,
  parseBoard,
  peersOf,
  boxOf,
  colOf,
  rowOf,
  solve,
} from "./sudoku";

const puzzleText =
  "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
const solutionText =
  "534678912672195348198342567859761423426853791713924856961537284287419635345286179";

describe("parseBoard", () => {
  it("parses 81 digits with 0 or . as empty", () => {
    const board = parseBoard(puzzleText.replace(/0/g, "."));
    expect(board).toHaveLength(CELL_COUNT);
    expect(board[0]).toBe(5);
    expect(board[2]).toBe(0);
  });

  it("rejects input of the wrong length", () => {
    expect(() => parseBoard("123")).toThrow();
  });

  it("rejects characters other than digits and dots", () => {
    expect(() => parseBoard("x" + puzzleText.slice(1))).toThrow();
  });
});

describe("rowOf, colOf, and boxOf", () => {
  it.each([
    [0, 0, 0, 0],
    [8, 0, 8, 2],
    [40, 4, 4, 4],
    [72, 8, 0, 6],
    [80, 8, 8, 8],
  ])("places cell %i in row %i, column %i, box %i", (index, row, col, box) => {
    expect([rowOf(index), colOf(index), boxOf(index)]).toEqual([row, col, box]);
  });
});

describe("createRng", () => {
  it("repeats the same sequence for the same seed, within [0, 1)", () => {
    const a = createRng(7);
    const b = createRng(7);
    const values = Array.from({ length: 100 }, () => a());
    expect(values).toEqual(Array.from({ length: 100 }, () => b()));
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
  });
});

describe("peersOf", () => {
  it("returns the 20 cells sharing a row, column, or box", () => {
    const peers = peersOf(0);
    expect(peers).toHaveLength(20);
    expect(peers).toContain(8); // same row
    expect(peers).toContain(72); // same column
    expect(peers).toContain(20); // same box
    expect(peers).not.toContain(0);
  });

  it("is symmetric for every cell", () => {
    for (let a = 0; a < CELL_COUNT; a++) {
      for (const b of peersOf(a)) expect(peersOf(b)).toContain(a);
    }
  });
});

describe("solve", () => {
  it("solves a known puzzle", () => {
    expect(solve(parseBoard(puzzleText))).toEqual(parseBoard(solutionText));
  });

  it("returns null for an unsolvable board", () => {
    const board = parseBoard(puzzleText);
    board[2] = 5; // duplicate 5 in row 0
    expect(solve(board)).toBeNull();
  });

  it("does not mutate its input", () => {
    const board = parseBoard(puzzleText);
    const copy = [...board];
    solve(board);
    expect(board).toEqual(copy);
  });
});

describe("countSolutions", () => {
  it("counts one solution for a proper puzzle", () => {
    expect(countSolutions(parseBoard(puzzleText))).toBe(1);
  });

  it("stops at the limit for an empty board", () => {
    expect(countSolutions(new Array(CELL_COUNT).fill(0), 2)).toBe(2);
  });
});

describe("findConflicts", () => {
  it("finds no conflicts in a valid board", () => {
    expect(findConflicts(parseBoard(puzzleText)).size).toBe(0);
  });

  it("flags every cell in a duplicate pair", () => {
    const board = parseBoard(puzzleText);
    board[2] = 5;
    expect([...findConflicts(board)].sort((a, b) => a - b)).toEqual([0, 2]);
  });

  it("finds duplicates in a column and in a box", () => {
    const column = parseBoard(puzzleText);
    column[18] = 5; // row 3, column 1 repeats the 5 above it
    expect([...findConflicts(column)].sort((a, b) => a - b)).toEqual([0, 18]);
    const box = parseBoard(puzzleText);
    box[20] = 3; // box 1 already has a 3 at row 1, column 2
    expect(findConflicts(box)).toContain(20);
    expect(findConflicts(box)).toContain(1);
  });

  it("ignores empty cells", () => {
    expect(findConflicts(new Array(CELL_COUNT).fill(0)).size).toBe(0);
  });
});

describe("isSolved", () => {
  it("is true only for a full valid board", () => {
    expect(isSolved(parseBoard(solutionText))).toBe(true);
    expect(isSolved(parseBoard(puzzleText))).toBe(false);
    const wrong = parseBoard(solutionText);
    [wrong[0], wrong[1]] = [wrong[1], wrong[0]];
    expect(isSolved(wrong)).toBe(false);
  });
});

describe("generatePuzzle", () => {
  it.each(["easy", "medium", "hard"] as const)(
    "creates a uniquely solvable %s puzzle",
    (difficulty) => {
      const { puzzle, solution } = generatePuzzle(difficulty, createRng(42));
      expect(puzzle).toHaveLength(CELL_COUNT);
      expect(isSolved(solution)).toBe(true);
      expect(countSolutions(puzzle)).toBe(1);
      expect(solve(puzzle)).toEqual(solution);
      puzzle.forEach((value, i) => {
        if (value !== 0) expect(value).toBe(solution[i]);
      });
      const clues = puzzle.filter((v) => v !== 0).length;
      expect(clues).toBeGreaterThanOrEqual(DIFFICULTY_CLUES[difficulty]);
      expect(clues).toBeLessThanOrEqual(DIFFICULTY_CLUES[difficulty] + 6);
    },
  );

  it("is deterministic for a given seed", () => {
    expect(generatePuzzle("easy", createRng(7))).toEqual(generatePuzzle("easy", createRng(7)));
  });

  it("varies between seeds", () => {
    expect(generatePuzzle("easy", createRng(1)).solution).not.toEqual(
      generatePuzzle("easy", createRng(2)).solution,
    );
  });
});

it("uses a 9 by 9 board", () => {
  expect(BOARD_SIZE).toBe(9);
});
