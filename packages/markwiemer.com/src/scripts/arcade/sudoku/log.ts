/** @file Activity log options for Sudoku moves. */
import type { HistoryOptions } from "../history";
import { copy } from "../copy";
import type { GameAction, GameState } from "./game";
import { colOf, rowOf } from "./sudoku";

const text = copy.sudoku.log;
const position = (index: number) => text.position(rowOf(index) + 1, colOf(index) + 1);

/** Activity log options for Sudoku: only board changes are undoable. */
export const SUDOKU_LOG: HistoryOptions<GameState, GameAction> = {
  isLogged: (action) => action.type === "input" || action.type === "erase",
  describe: (action, before) => {
    const cell = position(before.selected ?? 0);
    if (action.type === "erase") return text.erased(cell);
    if (action.type !== "input") return action.type;
    if (!before.notesMode) return text.placed(action.digit, cell);
    const had = (before.notes[before.selected ?? 0] & (1 << action.digit)) !== 0;
    return had ? text.removedNote(action.digit, cell) : text.addedNote(action.digit, cell);
  },
};
