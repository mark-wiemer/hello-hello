/** @file Blocked Up game state and reducer: sliding blocks, counting moves, and winning. */
import type { Difficulty, Puzzle } from "./levels";
import { isSolved, slideRange, type Block } from "./rules";

export type GameState = {
  difficulty: Difficulty;
  /** Level number within the difficulty, counted from 1 */
  level: number;
  blocks: Block[];
  /** Each block's position when the level began */
  start: number[];
  /** Fewest moves that solve the level */
  fewest: number;
  moves: number;
  /** The block that slid last, since sliding it again is still the same move */
  lastMoved: number | null;
};

export type GameAction = { type: "slide"; block: number; to: number } | { type: "restart" };

export function newGameState(
  difficulty: Difficulty,
  level: number,
  { blocks, fewest }: Puzzle,
): GameState {
  return {
    blocks,
    difficulty,
    fewest,
    lastMoved: null,
    level,
    moves: 0,
    start: blocks.map(({ position }) => position),
  };
}

export const isWon = ({ blocks }: GameState) => isSolved(blocks);

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === "restart") {
    if (state.moves === 0) return state;
    const blocks = state.blocks.map((block, i) => ({ ...block, position: state.start[i] }));
    return { ...state, blocks, lastMoved: null, moves: 0 };
  }
  const { block: index, to } = action;
  const block = state.blocks[index];
  if (!block || isWon(state) || to === block.position) return state;
  const { max, min } = slideRange(state.blocks, index);
  if (to < min || to > max) return state;
  return {
    ...state,
    blocks: state.blocks.map((other, i) => (i === index ? { ...other, position: to } : other)),
    lastMoved: index,
    moves: state.moves + (index === state.lastMoved ? 0 : 1),
  };
}
