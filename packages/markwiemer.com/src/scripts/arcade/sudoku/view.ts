/** @file Pure view model for Sudoku cells and keyboard input, used by the Sudoku page script. */
import { copy } from "../copy";
import type { Settings } from "../settings";
import { hasNote, type GameAction, type GameState } from "./game";
import { BOARD_SIZE, boxOf, colOf, findConflicts, rowOf } from "./sudoku";

const text = copy.sudoku;
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Background shading for a cell, strongest first. */
export type Shade = "selected" | "sameDigit" | "related" | "none";

/** Everything the page needs to draw and label one cell. */
export type CellView = {
  value: number;
  given: boolean;
  conflict: boolean;
  notes: number[];
  shade: Shade;
  label: string;
};

function shadeOf(state: GameState, index: number, settings: Settings): Shade {
  const { selected } = state;
  if (selected === null) return "none";
  if (index === selected) return "selected";
  const selectedValue = state.board[selected];
  if (settings.highlightMatches && selectedValue !== 0 && state.board[index] === selectedValue) {
    return "sameDigit";
  }
  const related =
    rowOf(index) === rowOf(selected) ||
    colOf(index) === colOf(selected) ||
    boxOf(index) === boxOf(selected);
  return related ? "related" : "none";
}

/**
 * Value first, then position, following Accessible Sudoku so players can stop listening early.
 * See the arcade credits.
 */
export function cellView(
  state: GameState,
  index: number,
  settings: Settings,
  conflicts: Set<number> = settings.showConflicts ? findConflicts(state.board) : new Set(),
): CellView {
  const value = state.board[index];
  const given = state.puzzle[index] !== 0;
  const conflict = conflicts.has(index);
  const notes = value === 0 ? DIGITS.filter((digit) => hasNote(state.notes[index], digit)) : [];
  const parts: string[] = [];
  if (value === 0) {
    parts.push(text.cell.empty);
    if (notes.length > 0) parts.push(text.cell.notes(notes.join(", ")));
  } else {
    parts.push(String(value));
    if (given) parts.push(text.cell.given);
    if (conflict) parts.push(text.cell.conflict);
  }
  parts.push(
    text.cell.box(boxOf(index) + 1),
    text.cell.row(rowOf(index) + 1),
    text.cell.column(colOf(index) + 1),
  );
  return {
    conflict,
    given,
    label: parts.join(", "),
    notes,
    shade: shadeOf(state, index, settings),
    value,
  };
}

const MOVES: Record<string, [number, number]> = {
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
};

/** The game action for a key, or null for keys the board ignores. */
export function keyToAction(key: string): GameAction | null {
  if (key in MOVES) {
    const [dRow, dCol] = MOVES[key];
    return { dCol, dRow, type: "move" };
  }
  // A single digit from 1 to 9
  if (/^[1-9]$/.test(key)) return { digit: Number(key), type: "input" };
  if (key === "Backspace" || key === "Delete" || key === "0") return { type: "erase" };
  if (key === "n" || key === "N") return { type: "toggleNotesMode" };
  return null;
}

/** How many of each digit 1 to 9 are on the board, so finished digits can be dimmed. */
export function digitCounts(state: GameState): number[] {
  return DIGITS.map((digit) => state.board.filter((value) => value === digit).length);
}

/** True once all nine of `digit` are placed, so the keypad and keyboard stop offering it. */
export function isDigitUsedUp(state: GameState, digit: number): boolean {
  return digitCounts(state)[digit - 1] >= BOARD_SIZE;
}

/** Cells per side, re-exported for the page script. */
export const SIZE = BOARD_SIZE;
