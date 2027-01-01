/** @file Tests for drawing rocks. */
import { expect, it } from "vitest";

import { rockArt } from "./art";
import { MINERALS, type Rock } from "./rules";

const rock: Rock = { mineral: "slate", shape: "crag", turns: 1 };

it("draws a rock the same way each time", () => {
  expect(rockArt(rock)).toBe(rockArt(rock));
});

it("gives each mineral its own marks, not only its own color", () => {
  const drawings = MINERALS.map((mineral) =>
    rockArt({ ...rock, mineral }).replace(`data-mineral="${mineral}"`, ""),
  );
  expect(new Set(drawings).size).toBe(MINERALS.length);
});
