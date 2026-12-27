/** @file Tests for the Army Capture rules. */
import { describe, expect, it } from "vitest";

import { copy } from "../copy";
import { army, battle, canMove, LAKES, moveTargets, RANKS, type Board, type Piece } from "./rules";

const red = (kind: Piece["kind"]): Piece => ({ kind, revealed: false, side: "red" });
const blue = (kind: Piece["kind"]): Piece => ({ kind, revealed: false, side: "blue" });
const board = (pieces: Record<number, Piece>): Board =>
  Array.from({ length: 100 }, (_, i) => pieces[i] ?? null);
const sorted = (cells: number[]) => [...cells].sort((a, b) => a - b);

describe("army", () => {
  it("has 40 pieces with the classic counts", () => {
    const count = (kind: Piece["kind"]) => army().filter((k) => k === kind).length;
    expect(army()).toHaveLength(40);
    expect([count("bomb"), count("scout"), count("miner"), count("marshal"), count("flag")]).toEqual(
      [6, 8, 5, 1, 1],
    );
  });
});

describe("moveTargets", () => {
  it("steps one square, never diagonally, off the board, or onto a friend", () => {
    const b = board({ 90: red("major"), 80: red("flag") });
    expect(moveTargets(b, 90)).toEqual([91]);
  });

  it("keeps bombs and flags still", () => {
    expect(moveTargets(board({ 55: red("bomb") }), 55)).toEqual([]);
    expect(moveTargets(board({ 55: red("flag") }), 55)).toEqual([]);
  });

  it("blocks the lakes", () => {
    expect(LAKES).toEqual([42, 43, 46, 47, 52, 53, 56, 57]);
    expect(sorted(moveTargets(board({ 62: red("major") }), 62))).toEqual([61, 63, 72]);
  });

  it("lets a scout slide in a straight line and stop on the first enemy", () => {
    const b = board({ 90: red("scout"), 91: red("flag"), 60: blue("major") });
    expect(sorted(moveTargets(b, 90))).toEqual([60, 70, 80]);
  });
});

describe("canMove", () => {
  it("is false when a side has only pieces that can't move", () => {
    expect(canMove(board({ 90: red("flag"), 91: red("bomb") }), "red")).toBe(false);
    expect(canMove(board({ 90: red("spy") }), "red")).toBe(true);
  });
});

describe("battle", () => {
  it.each([
    ["major", "captain", "attacker"],
    ["captain", "major", "defender"],
    ["major", "major", "neither"],
    ["miner", "bomb", "attacker"],
    ["marshal", "bomb", "defender"],
    ["spy", "marshal", "attacker"],
    ["marshal", "spy", "attacker"],
    ["spy", "scout", "defender"],
    ["scout", "flag", "attacker"],
  ] as const)("%s attacking %s: %s survives", (attacker, defender, result) => {
    expect(battle(attacker, defender)).toBe(result);
  });
});

describe("miner", () => {
  it("is explained by its number in the instructions and glossary", () => {
    const { glossary, howToPlay } = copy.armyCapture;
    const definition = glossary.terms.find(({ term }) => term === "miner")?.definition;
    expect(definition).toContain(`number ${RANKS.miner}`);
    expect(howToPlay.steps.join(" ")).toContain(`miner (number ${RANKS.miner})`);
  });
});
