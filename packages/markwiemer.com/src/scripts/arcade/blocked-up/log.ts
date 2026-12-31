/** @file Names of blocks and directions, and activity log options, for Blocked Up. */
import { copy } from "../copy";
import type { HistoryOptions } from "../history";
import type { GameAction, GameState } from "./game";
import { HEART, type Block } from "./rules";

const text = copy.blockedUp;

/** The letter painted on a block: A for the first block after the heart */
export const letterOf = (index: number) => String.fromCharCode("A".charCodeAt(0) + index - 1);

export const blockName = (index: number) =>
  index === HEART ? text.block.heart : text.block.lettered(letterOf(index));

/** The direction and distance from `block` to position `to`, e.g. `["left", 2]` */
export function slideTo({ axis, position }: Block, to: number): [string, number] {
  const { down, left, right, up } = text.directions;
  const [back, forward] = axis === "horizontal" ? [left, right] : [up, down];
  return [to < position ? back : forward, Math.abs(to - position)];
}

export const blockedUpLog: HistoryOptions<GameState, GameAction> = {
  describe: (action, before) =>
    action.type === "restart"
      ? text.log.restarted
      : text.log.slid(blockName(action.block), ...slideTo(before.blocks[action.block], action.to)),
};
