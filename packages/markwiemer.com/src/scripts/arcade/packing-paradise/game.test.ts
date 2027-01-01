/** @file Tests for playing Packing Paradise. */
import { expect, it } from "vitest";

import {
  drawRock,
  gameReducer,
  isOver,
  isStuck,
  MATCH_POINTS,
  newGameState,
  PACK_POINTS,
  poolGoal,
  START_TOSSES,
  TIDE_POINTS,
  type GameState,
} from "./game";
import { poolSpaces, type PackedRock, type Rock } from "./rules";

const pebble: Rock = { mineral: "slate", shape: "pebble", turns: 0 };
const slab: Rock = { mineral: "slate", shape: "slab", turns: 0 };
const boulder: Rock = { mineral: "quartz", shape: "boulder", turns: 0 };
const at = (rock: Rock, row: number, column: number): PackedRock => ({ ...rock, column, row });
const stateWith = (changes: Partial<GameState>): GameState => ({
  ...newGameState(1),
  hand: [pebble, slab, boulder],
  ...changes,
});
/** Pool 0 with pebbles of a far mineral everywhere but one space in every line */
const crowded = poolSpaces(0)
  .filter(({ column, row }) => column !== row && !(row === 4 && column === 5))
  .map(({ column, row }) => at({ ...pebble, mineral: "quartz" }, row, column));

it("deals the same rocks for the same seed", () => {
  expect(newGameState(7)).toEqual(newGameState(7));
  const shapes = Array.from({ length: 30 }, (_, draw) => drawRock(7, draw).shape);
  expect(new Set(shapes).size).toBeGreaterThan(4);
});

it("packs a rock, scores it, and refills the hand", () => {
  const state = stateWith({});
  const next = gameReducer(state, { column: 2, hand: 1, row: 2, type: "pack" });
  expect(next.rocks).toEqual([at(slab, 2, 2)]);
  expect(next.score).toBe(2 * PACK_POINTS);
  expect(next.hand).toEqual([pebble, drawRock(state.seed, state.drawn), boulder]);
});

it("ignores a rock that doesn't fit", () => {
  const state = stateWith({});
  expect(gameReducer(state, { column: 0, hand: 0, row: 0, type: "pack" })).toBe(state);
});

it("scores touching rocks of the same mineral", () => {
  const state = stateWith({ rocks: [at(slab, 2, 2)] });
  const next = gameReducer(state, { column: 4, hand: 0, row: 2, type: "pack" });
  expect(next.score).toBe(PACK_POINTS + MATCH_POINTS);
});

it("counts and scores rocks the tide carries away", () => {
  const state = stateWith({ rocks: [at({ ...slab, mineral: "quartz" }, 0, 1)] });
  const next = gameReducer(state, { column: 3, hand: 0, row: 0, type: "pack" });
  expect(next).toMatchObject({ carried: 2, rocks: [], score: PACK_POINTS + 3 * TIDE_POINTS });
});

it("moves on to an empty pool with one more toss at the goal", () => {
  const far = at(boulder, 2, 2);
  const state = stateWith({ carried: poolGoal(0) - 2, rocks: [at(slab, 0, 1), far] });
  const next = gameReducer(state, { column: 3, hand: 0, row: 0, type: "pack" });
  expect(next).toMatchObject({ carried: 0, pool: 1, rocks: [], tosses: START_TOSSES + 1 });
});

it("turns a rock in the hand", () => {
  const next = gameReducer(stateWith({}), { hand: 1, type: "turn" });
  expect(next.hand[1]).toEqual({ ...slab, turns: 1 });
});

it("tosses a rock until no tosses are left", () => {
  const next = gameReducer(stateWith({ tosses: 1 }), { hand: 2, type: "toss" });
  expect(next.tosses).toBe(0);
  expect(next.hand[2]).toEqual(drawRock(1, 3));
  expect(gameReducer(next, { hand: 2, type: "toss" })).toBe(next);
});

it("ends when nothing fits and no tosses are left", () => {
  const stuck = stateWith({ hand: [boulder, boulder, boulder], rocks: crowded });
  expect(isStuck(stuck)).toBe(true);
  expect(isOver(stuck)).toBe(false);
  expect(isOver({ ...stuck, tosses: 0 })).toBe(true);
  expect(isStuck({ ...stuck, hand: [boulder, pebble, boulder] })).toBe(false);
});
