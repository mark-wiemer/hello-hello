/** @file Tests the workout timer's phase titles. */
import { describe, expect, test } from "vitest";
import { completedTitle, phaseTitle } from "./title";

describe("phase title", () => {
  const cases = [
    { type: "prep", rep: 0, expected: "Prepare" },
    { type: "work", rep: 2, expected: "Work 2" },
    { type: "rest", rep: 22, expected: "Rest 22-23" },
  ] as const;
  for (const { type, rep, expected } of cases) {
    test(`names a ${type} phase`, () => {
      expect(phaseTitle({ type, rep })).toBe(expected);
    });
  }
});

describe("completed title", () => {
  test("counts the completed reps", () => {
    expect(completedTitle(18)).toBe("Completed 18");
  });
});
