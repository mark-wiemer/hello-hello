/** @file Tests for Blocked Up's board rules. */
import { expect, it } from "vitest";

import { isSolved, isValidBoard, slideRange, type Block } from "./rules";

const heart: Block = { axis: "horizontal", lane: 2, length: 2, position: 0 };
const wall: Block = { axis: "vertical", lane: 4, length: 3, position: 1 };

it("lets a block slide along its axis until something is in the way", () => {
  expect(slideRange([heart, wall], 0)).toEqual({ max: 2, min: 0 });
  expect(slideRange([heart, wall], 1)).toEqual({ max: 3, min: 0 });
});

it("is solved once the heart block reaches the exit", () => {
  expect(isSolved([heart])).toBe(false);
  expect(isSolved([{ ...heart, position: 4 }])).toBe(true);
});

it("rejects blocks that overlap, leave the board, or sit in the wrong lane", () => {
  expect(isValidBoard([heart, wall])).toBe(true);
  expect(isValidBoard([heart, { ...wall, lane: 1 }])).toBe(false);
  expect(isValidBoard([heart, { ...wall, position: 4 }])).toBe(false);
  expect(isValidBoard([{ ...heart, lane: 1 }])).toBe(false);
  expect(isValidBoard([])).toBe(false);
});
