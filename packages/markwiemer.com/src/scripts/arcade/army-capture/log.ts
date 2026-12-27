/** @file Activity log options and square names for Army Capture. */
import { copy } from "../copy";
import type { HistoryOptions } from "../history";
import { isRobotTurn, type GameAction, type GameState } from "./game";
import { battle, SIZE } from "./rules";

const text = copy.armyCapture;

/** Columns A to J from the left, rows 1 to 10 from red's side */
export function squareName(square: number): string {
  return `${"ABCDEFGHIJ"[square % SIZE]}${SIZE - Math.floor(square / SIZE)}`;
}

/** What an attack did, e.g. `Major beat Captain` */
export function battleText({ lastBattle }: GameState): string {
  if (!lastBattle) return "";
  const { attacker, defender, side } = lastBattle;
  return text.log.battle(
    text.sides[side],
    text.pieces[attacker],
    text.pieces[defender],
    battle(attacker, defender),
  );
}

export const armyCaptureLog: HistoryOptions<GameState, GameAction> = {
  describe: (action, before, after) => {
    const side = text.sides[before.turn];
    if (action.type === "ready") return text.log.ready(side);
    const from = squareName(action.from);
    const to = squareName(action.to);
    if (action.type === "swap") return text.log.swapped(side, from, to);
    const moved = text.log.moved(side, from, to);
    return after.lastBattle ? `${moved}. ${battleText(after)}` : moved;
  },
  // Robot moves stay out of history, so one undo returns to the person's last move
  isLogged: (_action, before) => !isRobotTurn(before),
};
