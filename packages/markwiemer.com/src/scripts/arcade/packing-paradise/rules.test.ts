/** @file Tests for Packing Paradise's rules. */
import { describe, expect, it } from "vitest";

import {
  carriedRocks,
  coveredSpaces,
  fits,
  fitsAnywhere,
  matchingNeighbors,
  poolMap,
  POOLS,
  poolSpaces,
  rockSpaces,
  SHAPE_NAMES,
  spotCovering,
  TURNS,
  type PackedRock,
  type Shape,
} from "./rules";

const packed = (shape: Shape, row: number, column: number, turns = 0): PackedRock => ({
  column,
  mineral: "slate",
  row,
  shape,
  turns,
});

describe("pools", () => {
  it.each(POOLS.map((_, pool) => pool))("pool %i has even lines of at least 3 spaces", (pool) => {
    const map = poolMap(pool);
    expect(new Set(map.map((line) => line.length)).size).toBe(1);
    for (const key of ["row", "column"] as const) {
      const lines = new Set(poolSpaces(pool).map((space) => space[key]));
      for (const line of lines) {
        const size = poolSpaces(pool).filter((space) => space[key] === line).length;
        expect(size).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("starts over after the last pool", () => {
    expect(poolMap(POOLS.length)).toEqual(poolMap(0));
  });
});

it("turns rocks clockwise, back to the start after four turns", () => {
  expect(rockSpaces({ shape: "slab", turns: 1 })).toEqual([
    { column: 0, row: 0 },
    { column: 0, row: 1 },
  ]);
  for (const shape of SHAPE_NAMES) {
    expect(rockSpaces({ shape, turns: TURNS })).toEqual(rockSpaces({ shape, turns: 0 }));
  }
});

it("keeps rocks inside the pool and off each other", () => {
  expect(fits(0, [], packed("pebble", 0, 0))).toBe(false);
  expect(fits(0, [], packed("pebble", 0, 1))).toBe(true);
  expect(fits(0, [], packed("ledge", 1, 4))).toBe(false);
  expect(fits(0, [packed("slab", 1, 0)], packed("pebble", 1, 1))).toBe(false);
});

it("finds the most centered spot that covers a space", () => {
  expect(spotCovering(0, [], packed("ledge", 0, 0), { column: 2, row: 1 })).toMatchObject({
    column: 1,
    row: 1,
  });
  expect(spotCovering(0, [], packed("ledge", 0, 0), { column: 0, row: 1 })).toMatchObject({
    column: 0,
    row: 1,
  });
  const inTheWay = [packed("pebble", 1, 0)];
  expect(spotCovering(0, inTheWay, packed("ledge", 0, 0), { column: 0, row: 1 })).toBeNull();
});

it("knows when a rock fits only after turning", () => {
  const all = poolSpaces(0).filter(({ column, row }) => !(column === 2 && row < 3));
  const rocks = all.map(({ column, row }) => packed("pebble", row, column));
  expect(fitsAnywhere(0, rocks, packed("ledge", 0, 0))).toBe(true);
  expect(fitsAnywhere(0, rocks, packed("boulder", 0, 0))).toBe(false);
});

it("matches touching rocks of the same mineral", () => {
  const same = packed("pebble", 1, 1);
  const other: PackedRock = { ...packed("pebble", 2, 2), mineral: "quartz" };
  const diagonal = packed("pebble", 2, 3);
  expect(matchingNeighbors([same, other, diagonal], packed("pebble", 1, 2))).toEqual([same]);
});

describe("the tide", () => {
  it("carries away whole rocks that touch a full row", () => {
    const hanging = packed("hook", 0, 1);
    const bystander = packed("pebble", 2, 4);
    // The top row of pool 0 covers columns 1 to 3
    const rocks = [hanging, packed("slab", 0, 2), bystander];
    expect(coveredSpaces(hanging)).toContainEqual({ column: 2, row: 2 });
    expect(carriedRocks(0, rocks)).toEqual(rocks.slice(0, 2));
  });

  it("comes in for a full column", () => {
    // The first column of pool 0 covers rows 1 to 3
    const rocks = [packed("ledge", 1, 0, 1)];
    expect(carriedRocks(0, rocks)).toEqual(rocks);
  });

  it("stays out while no line is full", () => {
    expect(carriedRocks(0, [packed("slab", 0, 1)])).toEqual([]);
  });
});
