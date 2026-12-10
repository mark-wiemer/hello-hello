/** @file Sudoku board helpers: seeded RNG, peers, conflicts, solver, and unique-solution puzzle generator. */

/** A Sudoku board: 81 cells in row-major order, 0 means empty. */
export type Board = number[];

export type Difficulty = "easy" | "medium" | "hard";

export const BOARD_SIZE = 9;
export const BOX_SIZE = 3;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

/** Target number of given digits per difficulty. */
export const DIFFICULTY_CLUES: Record<Difficulty, number> = {
  easy: 40,
  medium: 32,
  hard: 26,
};

export type Rng = () => number;

/** Seeded pseudo-random number generator (mulberry32), returns floats in [0, 1). */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Parse an 81-character string; `0` or `.` mean empty. */
export function parseBoard(text: string): Board {
  if (text.length !== CELL_COUNT) {
    throw new Error(`Expected ${CELL_COUNT} cells, got ${text.length}`);
  }
  if (!/^[0-9.]*$/.test(text)) throw new Error("Expected only digits and dots");
  return [...text].map((ch) => (ch === "." ? 0 : Number(ch)));
}

export const rowOf = (index: number) => Math.floor(index / BOARD_SIZE);
export const colOf = (index: number) => index % BOARD_SIZE;
export const boxOf = (index: number) =>
  Math.floor(rowOf(index) / BOX_SIZE) * BOX_SIZE + Math.floor(colOf(index) / BOX_SIZE);

const PEERS: number[][] = Array.from({ length: CELL_COUNT }, (_, index) => {
  const peers: number[] = [];
  for (let other = 0; other < CELL_COUNT; other++) {
    if (
      other !== index &&
      (rowOf(other) === rowOf(index) ||
        colOf(other) === colOf(index) ||
        boxOf(other) === boxOf(index))
    ) {
      peers.push(other);
    }
  }
  return peers;
});

/** Cells that share a row, column, or box with `index`. */
export function peersOf(index: number): number[] {
  return PEERS[index];
}

/** Indices of filled cells whose value repeats in a row, column, or box. */
export function findConflicts(board: Board): Set<number> {
  const conflicts = new Set<number>();
  board.forEach((value, index) => {
    if (value !== 0 && PEERS[index].some((peer) => board[peer] === value)) {
      conflicts.add(index);
    }
  });
  return conflicts;
}

export function isSolved(board: Board): boolean {
  return board.every((value) => value !== 0) && findConflicts(board).size === 0;
}

function candidates(board: Board, index: number): number[] {
  const used = new Set(PEERS[index].map((peer) => board[peer]));
  const result: number[] = [];
  for (let value = 1; value <= BOARD_SIZE; value++) {
    if (!used.has(value)) result.push(value);
  }
  return result;
}

/** Empty cell with the fewest candidates, or -1 when full. */
function bestEmptyCell(board: Board): { index: number; options: number[] } {
  let best = { index: -1, options: [] as number[] };
  for (let index = 0; index < CELL_COUNT; index++) {
    if (board[index] !== 0) continue;
    const options = candidates(board, index);
    if (best.index === -1 || options.length < best.options.length) {
      best = { index, options };
      if (options.length <= 1) break;
    }
  }
  return best;
}

/**
 * Backtracking search. Calls `onSolution` for each solution found;
 * stops when it returns true.
 */
function search(board: Board, onSolution: (board: Board) => boolean, rng?: Rng): boolean {
  const { index, options } = bestEmptyCell(board);
  if (index === -1) return onSolution(board);
  for (const value of rng ? shuffle(options, rng) : options) {
    board[index] = value;
    if (search(board, onSolution, rng)) {
      board[index] = 0;
      return true;
    }
  }
  board[index] = 0;
  return false;
}

/** Returns a solved copy of `board`, or null if it has no solution. */
export function solve(board: Board): Board | null {
  if (findConflicts(board).size > 0) return null;
  let solution: Board | null = null;
  search([...board], (solved) => {
    solution = [...solved];
    return true;
  });
  return solution;
}

/** Counts solutions, stopping once `limit` is reached. */
export function countSolutions(board: Board, limit = 2): number {
  if (findConflicts(board).size > 0) return 0;
  let count = 0;
  search([...board], () => ++count >= limit);
  return count;
}

function generateSolved(rng: Rng): Board {
  let solution: Board = [];
  search(
    new Array(CELL_COUNT).fill(0),
    (solved) => {
      solution = [...solved];
      return true;
    },
    rng,
  );
  return solution;
}

/** Creates a puzzle with exactly one solution. */
export function generatePuzzle(
  difficulty: Difficulty,
  rng: Rng = Math.random,
): { puzzle: Board; solution: Board } {
  const solution = generateSolved(rng);
  const puzzle = [...solution];
  const target = DIFFICULTY_CLUES[difficulty];
  let clues = CELL_COUNT;
  for (const index of shuffle(
    Array.from({ length: CELL_COUNT }, (_, i) => i),
    rng,
  )) {
    if (clues <= target) break;
    const value = puzzle[index];
    puzzle[index] = 0;
    if (countSolutions(puzzle) === 1) {
      clues--;
    } else {
      puzzle[index] = value;
    }
  }
  return { puzzle, solution };
}
