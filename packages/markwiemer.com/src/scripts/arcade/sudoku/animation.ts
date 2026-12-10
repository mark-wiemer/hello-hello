/**
 * @file Pure rules for which Sudoku changes get an animation.
 * The page compares the state it last drew with the next one and animates only the differences.
 */
import type { GameState } from "./game";

/** True when both states belong to the same puzzle, so their differences are moves, not a new game. */
function samePuzzle(before: GameState, after: GameState): boolean {
  return before.puzzle === after.puzzle || before.puzzle.every((v, i) => v === after.puzzle[i]);
}

/**
 * Cells that now hold a digit they didn't hold before, so the digit can plonk onto the board.
 * Notes, erasing, and a new board never plonk.
 */
export function placedCells(before: GameState | null, after: GameState): number[] {
  if (before === null || !samePuzzle(before, after)) return [];
  return after.board.flatMap((value, index) =>
    value !== 0 && value !== before.board[index] ? [index] : [],
  );
}
