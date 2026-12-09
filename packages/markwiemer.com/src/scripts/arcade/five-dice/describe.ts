/** @file Activity log text for Five Dice moves. */
import { copy } from "../copy";

import type { GameAction, GameState } from "./game";
import { CATEGORIES } from "./scoring";

/** Activity log text for a Five Dice action, also read aloud on undo and redo. */
export function describeAction(action: GameAction, before: GameState, after: GameState): string {
  switch (action.type) {
    case "roll":
      return copy.fiveDice.log.rolled(after.dice.join(", "));
    case "toggleHold": {
      const describeHold = after.held[action.index]
        ? copy.fiveDice.log.kept
        : copy.fiveDice.log.released;
      return describeHold(action.index + 1, after.dice[action.index]);
    }
    case "score": {
      const label = CATEGORIES.find((c) => c.id === action.category)?.label ?? action.category;
      return copy.fiveDice.log.scored(after.card[action.category] ?? 0, label);
    }
  }
}
