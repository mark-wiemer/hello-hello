/** @file Activity log options and player names for Five Dice. */
import { copy } from "../copy";
import type { HistoryOptions } from "../history";
import { isRobotTurn, type GameAction, type GameState } from "./game";

const text = copy.fiveDice;

export function playerName({ cards, mode, names }: GameState, player: number): string {
  if (names[player]) return names[player];
  if (mode === "robot") return player === 0 ? text.you : text.robot;
  return cards.length === 1 ? text.you : text.player(player + 1);
}

export const fiveDiceLog: HistoryOptions<GameState, GameAction> = {
  describe: (action, before, after) => {
    const player = playerName(before, before.turn);
    if (action.type === "roll") {
      const rolled = text.log.rolled(player, after.dice.join(", "));
      if (before.superDie !== null || after.superDie === null) return rolled;
      return `${rolled}. ${text.log.superDie(after.superDie, after.superDie === after.dice[0])}`;
    }
    if (action.type === "hold") {
      const value = before.dice[action.index];
      return before.held[action.index]
        ? text.log.released(player, value)
        : text.log.held(player, value);
    }
    const points = after.cards[before.turn].scores[action.category] ?? 0;
    return text.log.scored(player, points, text.names[action.category]);
  },
  // Robot moves stay out of history, so one undo returns to the person's last move
  isLogged: (_action, before) => !isRobotTurn(before),
};
