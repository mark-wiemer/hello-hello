/** @file Packing Paradise game state and reducer: packing, turning, and tossing rocks. */
import { createRng } from "../seeded-rng";
import {
  carriedRocks,
  fits,
  fitsAnywhere,
  matchingNeighbors,
  MINERALS,
  rockSpaces,
  SHAPE_NAMES,
  SHAPES,
  TURNS,
  type PackedRock,
  type Rock,
  type Space,
} from "./rules";

export const HAND_SIZE = 3;
export const START_TOSSES = 3;
/** Points for each space a rock covers when you pack it */
export const PACK_POINTS = 1;
/** Points for each packed rock of the same mineral that the new rock touches */
export const MATCH_POINTS = 5;
/** Points for each space the tide clears */
export const TIDE_POINTS = 3;

export type GameState = {
  /** Decides every rock of the game, so undo and redo bring back the same ones */
  seed: number;
  /** Rocks washed up so far */
  drawn: number;
  /** Pools finished so far */
  pool: number;
  hand: Rock[];
  rocks: PackedRock[];
  /** Rocks carried away from this pool */
  carried: number;
  score: number;
  tosses: number;
};

export type GameAction =
  | ({ type: "pack"; hand: number } & Space)
  | { type: "turn"; hand: number }
  | { type: "toss"; hand: number };

/** Rocks the tide must carry away from a pool before you move on. */
export const poolGoal = (pool: number) => 10 + 2 * pool;

const TOTAL_WEIGHT = SHAPE_NAMES.reduce((sum, name) => sum + SHAPES[name].weight, 0);
/** Keeps the random numbers of neighboring draws apart */
const DRAW_STRIDE = 7919;

/** The rock that washes up at a draw number. */
export function drawRock(seed: number, draw: number): Rock {
  const rng = createRng(seed + draw * DRAW_STRIDE);
  let left = rng() * TOTAL_WEIGHT;
  const shape = SHAPE_NAMES.find((name) => (left -= SHAPES[name].weight) < 0) ?? SHAPE_NAMES[0];
  return {
    mineral: MINERALS[Math.floor(rng() * MINERALS.length)],
    shape,
    turns: Math.floor(rng() * TURNS),
  };
}

export const newGameState = (seed: number): GameState => ({
  carried: 0,
  drawn: HAND_SIZE,
  hand: Array.from({ length: HAND_SIZE }, (_, draw) => drawRock(seed, draw)),
  pool: 0,
  rocks: [],
  score: 0,
  seed,
  tosses: START_TOSSES,
});

/** True when no rock in the hand fits, turned any way. */
export const isStuck = ({ hand, pool, rocks }: GameState) =>
  !hand.some((rock) => fitsAnywhere(pool, rocks, rock));

export const isOver = (state: GameState) => state.tosses === 0 && isStuck(state);

const replaceRock = (state: GameState, index: number, rock: Rock) =>
  state.hand.map((other, i) => (i === index ? rock : other));

/** The state after the rock at `index` leaves the hand and the next one takes its place. */
const refill = (state: GameState, index: number): GameState => ({
  ...state,
  drawn: state.drawn + 1,
  hand: replaceRock(state, index, drawRock(state.seed, state.drawn)),
});

function pack(state: GameState, index: number, { column, row }: Space): GameState {
  const packed: PackedRock = { ...state.hand[index], column, row };
  if (!fits(state.pool, state.rocks, packed)) return state;
  const rocks = [...state.rocks, packed];
  const gone = carriedRocks(state.pool, rocks);
  const size = (rock: Rock) => rockSpaces(rock).length;
  const next: GameState = {
    ...refill(state, index),
    carried: state.carried + gone.length,
    rocks: rocks.filter((rock) => !gone.includes(rock)),
    score:
      state.score +
      size(packed) * PACK_POINTS +
      matchingNeighbors(state.rocks, packed).length * MATCH_POINTS +
      gone.reduce((sum, rock) => sum + size(rock), 0) * TIDE_POINTS,
  };
  if (next.carried < poolGoal(state.pool)) return next;
  return { ...next, carried: 0, pool: state.pool + 1, rocks: [], tosses: state.tosses + 1 };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  const rock = state.hand[action.hand];
  if (!rock || isOver(state)) return state;
  switch (action.type) {
    case "pack":
      return pack(state, action.hand, action);
    case "toss":
      if (state.tosses === 0) return state;
      return { ...refill(state, action.hand), tosses: state.tosses - 1 };
    case "turn": {
      const turned = { ...rock, turns: (rock.turns + 1) % TURNS };
      return { ...state, hand: replaceRock(state, action.hand, turned) };
    }
  }
}
