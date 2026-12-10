/**
 * @file Pure rules for which Sudoku changes get an animation.
 * The page compares the state it last drew with the next one and animates only the differences.
 */
import { hasNote, type GameState } from "./game";
import { BOARD_SIZE, type Rng } from "./sudoku";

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

/** True only for the move that solves the puzzle, not for redrawing or reopening a won one. */
export function justWon(before: GameState | null, after: GameState): boolean {
  return before !== null && samePuzzle(before, after) && !before.won && after.won;
}

/** How far along the win wave a cell is: 0 for the top left cell, 16 for the bottom right. */
export function waveStep(index: number): number {
  return Math.floor(index / BOARD_SIZE) + (index % BOARD_SIZE);
}

/** Confetti color names; `sudoku.css` maps each to a color from the current arcade style. */
export const CONFETTI_COLORS = ["accent", "player", "notice", "text"];

/** One piece of win confetti, all measured so CSS can use them directly. */
export type ConfettiPiece = {
  /** Name from `CONFETTI_COLORS` */
  color: string;
  /** Milliseconds before the piece starts to fall */
  delay: number;
  /** Sideways drift while falling, in viewport widths */
  drift: number;
  /** Start position across the screen, as a percentage */
  left: number;
  /** Total turn while falling, in degrees */
  spin: number;
};

/** `count` confetti pieces scattered with `random`, cycling through every color. */
export function confettiPieces(count: number, random: Rng): ConfettiPiece[] {
  return Array.from({ length: count }, (_, i) => ({
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    delay: Math.round(random() * 600),
    drift: Math.round((random() - 0.5) * 30),
    left: random() * 100,
    spin: Math.round((random() - 0.5) * 1440),
  }));
}
