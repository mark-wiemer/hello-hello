/**
 * @file Pure rules for which Sudoku changes get an animation.
 * The page compares the state it last drew with the next one and animates only the differences.
 */
import { hasNote, type GameState } from "./game";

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

/** A note one cell gained, e.g. `{ digit: 4, index: 2 }`. */
export type AddedNote = { digit: number; index: number };

/**
 * Notes that weren't in their cell before, so each can be penciled in.
 * Removed notes and a new board never animate.
 */
export function addedNotes(before: GameState | null, after: GameState): AddedNote[] {
  if (before === null || !samePuzzle(before, after)) return [];
  return after.notes.flatMap((mask, index) => {
    const gained = mask & ~before.notes[index];
    if (gained === 0) return [];
    return [1, 2, 3, 4, 5, 6, 7, 8, 9]
      .filter((digit) => hasNote(gained, digit))
      .map((digit) => ({ digit, index }));
  });
}
