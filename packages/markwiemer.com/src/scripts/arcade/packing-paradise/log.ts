/** @file Names of rocks and activity log options for Packing Paradise. */
import { copy } from "../copy";
import type { HistoryOptions } from "../history";
import type { GameAction, GameState } from "./game";
import type { Rock } from "./rules";

const text = copy.packingParadise;

export const rockName = ({ mineral, shape }: Rock) =>
  text.rock(text.minerals[mineral], text.shapes[shape]);

/** Rocks the tide took between two states, even when that finished the pool. */
const tideCount = (before: GameState, after: GameState) =>
  before.rocks.length + 1 - after.rocks.length;

export const packingParadiseLog: HistoryOptions<GameState, GameAction> = {
  describe: (action, before, after) => {
    const name = rockName(before.hand[action.hand]);
    if (action.type === "toss") return text.log.tossed(name);
    if (action.type === "turn") return text.log.turned(name);
    const packed = text.log.packed(name, action.row + 1, action.column + 1);
    if (after.pool !== before.pool) return text.log.finishedPool(packed, after.pool + 1);
    const gone = tideCount(before, after);
    return gone > 0 ? text.log.tide(packed, gone) : packed;
  },
  // Turning a rock changes nothing in the pool, so it isn't worth an undo step
  isLogged: ({ type }) => type !== "turn",
};
