/** @file Tests for playing Blocked Up. */
import { expect, it } from "vitest";

import { gameReducer, isWon, newGameState, type GameState } from "./game";
import type { Block } from "./rules";

const heart: Block = { axis: "horizontal", lane: 2, length: 2, position: 0 };
const wall: Block = { axis: "vertical", lane: 4, length: 3, position: 0 };
const start = newGameState("easy", 1, { blocks: [heart, wall], fewest: 2 });

const slide = (state: GameState, block: number, to: number) =>
  gameReducer(state, { block, to, type: "slide" });

it("slides a block and counts the move", () => {
  const next = slide(start, 1, 3);
  expect(next.blocks[1].position).toBe(3);
  expect(next.moves).toBe(1);
});

it("ignores slides through other blocks, off the board, or to the same place", () => {
  expect(slide(start, 0, 4)).toBe(start);
  expect(slide(start, 1, 9)).toBe(start);
  expect(slide(start, 1, 0)).toBe(start);
  expect(slide(start, 7, 1)).toBe(start);
});

it("counts sliding the same block twice in a row as one move", () => {
  const twice = slide(slide(start, 1, 1), 1, 3);
  expect(twice.moves).toBe(1);
  expect(slide(twice, 0, 1).moves).toBe(2);
});

it("wins when the heart block reaches the exit, then stops", () => {
  const won = slide(slide(start, 1, 3), 0, 4);
  expect(isWon(won)).toBe(true);
  expect(won.moves).toBe(2);
  expect(slide(won, 0, 0)).toBe(won);
});

it("starts the level over", () => {
  const moved = slide(start, 1, 3);
  expect(gameReducer(moved, { type: "restart" })).toEqual(start);
  expect(gameReducer(start, { type: "restart" })).toBe(start);
});
