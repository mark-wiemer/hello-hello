/** @file Tests for Blocked Up's solver. */
import { expect, it } from "vitest";

import { SIZE, type Block } from "./rules";
import { explore } from "./solver";

const heart: Block = { axis: "horizontal", lane: 2, length: 2, position: 0 };

/** Fewest moves to solve `blocks`, straight from the solver */
const fewest = (blocks: Block[]) => explore(blocks)?.distances[0];

it("counts a slide of any distance as one move", () => {
  expect(fewest([heart])).toBe(1);
});

it("counts moving a block out of the way", () => {
  expect(fewest([heart, { axis: "vertical", lane: 4, length: 3, position: 0 }])).toBe(2);
});

it("solves a very hard board in 51 moves", () => {
  // One letter per square, `o` is empty and A is the heart block
  const squares = [..."GBBoLoGHIoLMGHIAAMCCCKoMooJKDDEEJFFo"];
  const letters = [...new Set(squares)].filter((letter) => letter !== "o").sort();
  const blocks = letters.map((letter): Block => {
    const covered = squares.flatMap((other, i) => (other === letter ? [i] : []));
    const row = Math.floor(covered[0] / SIZE);
    const column = covered[0] % SIZE;
    return covered[1] - covered[0] === 1
      ? { axis: "horizontal", lane: row, length: covered.length, position: column }
      : { axis: "vertical", lane: column, length: covered.length, position: row };
  });
  expect(explore(blocks, 5000)?.distances[0]).toBe(51);
});

it("gives up on boards with too many positions", () => {
  expect(explore([heart], 2)).toBeNull();
});
