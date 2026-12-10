/** @file Sudoku game state and reducer: selection, digits, notes, and win detection. */
import { BOARD_SIZE, CELL_COUNT, isSolved, peersOf, type Board, type Difficulty } from "./sudoku";

export type GameState = {
  difficulty: Difficulty;
  puzzle: Board;
  solution: Board;
  board: Board;
  /** Pencil marks per cell, as a bitmask where bit n means digit n. */
  notes: number[];
  selected: number | null;
  notesMode: boolean;
  won: boolean;
};

export type GameAction =
  | { type: "select"; index: number }
  | { type: "move"; dRow: number; dCol: number }
  | { type: "input"; digit: number }
  | { type: "erase" }
  | { type: "toggleNotesMode" };

export const hasNote = (mask: number, digit: number) => (mask & (1 << digit)) !== 0;

export function newGameState(
  { puzzle, solution }: { puzzle: Board; solution: Board },
  difficulty: Difficulty,
): GameState {
  return {
    difficulty,
    puzzle,
    solution,
    board: [...puzzle],
    notes: new Array(CELL_COUNT).fill(0),
    selected: null,
    notesMode: false,
    won: false,
  };
}

const wrap = (n: number) => (n + BOARD_SIZE) % BOARD_SIZE;

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "select":
      return { ...state, selected: action.index };
    case "move": {
      // The first arrow press lands on the first cell
      if (state.selected === null) return { ...state, selected: 0 };
      const current = state.selected;
      const row = wrap(Math.floor(current / BOARD_SIZE) + action.dRow);
      const col = wrap((current % BOARD_SIZE) + action.dCol);
      return { ...state, selected: row * BOARD_SIZE + col };
    }
    case "toggleNotesMode":
      return { ...state, notesMode: !state.notesMode };
  }

  const index = state.selected;
  if (state.won || index === null || state.puzzle[index] !== 0) return state;

  if (action.type === "erase") {
    if (state.board[index] === 0 && state.notes[index] === 0) return state;
    const board = [...state.board];
    const notes = [...state.notes];
    board[index] = 0;
    notes[index] = 0;
    return { ...state, board, notes };
  }

  const { digit } = action;
  if (state.notesMode) {
    if (state.board[index] !== 0) return state;
    const notes = [...state.notes];
    notes[index] ^= 1 << digit;
    return { ...state, notes };
  }

  if (state.board[index] === digit) return state;
  const board = [...state.board];
  const notes = [...state.notes];
  board[index] = digit;
  notes[index] = 0;
  for (const peer of peersOf(index)) notes[peer] &= ~(1 << digit);
  return { ...state, board, notes, won: isSolved(board) };
}
