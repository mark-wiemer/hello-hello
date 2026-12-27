/** @file Tests for the Army Capture game reducer, robot, saved game and activity log. */
import { describe, expect, it } from "vitest";

import { memoryStore } from "../store";
import { gameReducer, newGameState, type GameState } from "./game";
import { squareName, armyCaptureLog } from "./log";
import { robotAction } from "./robot";
import { loadGame, saveGame, ARMY_CAPTURE_KEY } from "./storage";
import { LAKES, type Kind, type Piece, type Side } from "./rules";

const piece = (side: Side, kind: Kind): Piece => ({ kind, revealed: false, side });
function playing(pieces: Record<number, Piece>, extra: Partial<GameState> = {}): GameState {
  const board = Array.from({ length: 100 }, (_, i) => pieces[i] ?? null);
  return { ...newGameState("players", 1), board, phase: "play", ...extra };
}
const move = (state: GameState, from: number, to: number) =>
  gameReducer(state, { from, to, type: "move" });

describe("setup", () => {
  it("gives each side 40 pieces on its own four rows, flag in the back row", () => {
    const { board } = newGameState("players", 7);
    expect(board.slice(0, 40).every((p) => p?.side === "blue")).toBe(true);
    expect(board.slice(60).every((p) => p?.side === "red")).toBe(true);
    expect(board.slice(40, 60).every((p) => p === null)).toBe(true);
    expect(board.slice(0, 10).some((p) => p?.kind === "flag")).toBe(true);
    expect(board.slice(90).some((p) => p?.kind === "flag")).toBe(true);
  });

  it("swaps only your own pieces", () => {
    const state = newGameState("players", 7);
    const swapped = gameReducer(state, { from: 60, to: 99, type: "swap" });
    expect(swapped.board[60]).toEqual(state.board[99]);
    expect(gameReducer(state, { from: 60, to: 0, type: "swap" })).toBe(state);
  });

  it("lets red then blue set up before red moves first", () => {
    const blueSetup = gameReducer(newGameState("players", 7), { type: "ready" });
    expect([blueSetup.phase, blueSetup.turn]).toEqual(["setup", "blue"]);
    const play = gameReducer(blueSetup, { type: "ready" });
    expect([play.phase, play.turn]).toEqual(["play", "red"]);
  });

  it("starts play at once against the robot", () => {
    expect(gameReducer(newGameState("robot", 7), { type: "ready" }).phase).toBe("play");
  });
});

describe("moving", () => {
  const pieces = { 0: piece("blue", "flag"), 1: piece("blue", "scout"), 90: piece("red", "major") };

  it("passes the turn and rejects illegal moves", () => {
    const state = playing(pieces);
    expect(move(state, 90, 80).turn).toBe("blue");
    expect(move(state, 90, 70)).toBe(state);
    expect(move(state, 1, 11)).toBe(state);
  });

  it("reveals the survivor of a battle", () => {
    const next = move(playing({ ...pieces, 80: piece("blue", "captain") }), 90, 80);
    expect(next.board[80]).toEqual({ kind: "major", revealed: true, side: "red" });
    expect(next.board[90]).toBeNull();
  });

  it("wins by capturing the flag", () => {
    const next = move(playing({ ...pieces, 80: piece("blue", "flag") }), 90, 80);
    expect([next.phase, next.winner]).toEqual(["over", "red"]);
  });

  it("wins when the other side can't move", () => {
    const next = move(playing({ 0: piece("blue", "flag"), 90: piece("red", "major") }), 90, 80);
    expect([next.phase, next.winner]).toEqual(["over", "red"]);
  });

  it("forbids a third trip between the same two squares", () => {
    let state = playing(pieces);
    state = move(state, 90, 80);
    state = move(state, 1, 11);
    state = move(state, 80, 90);
    state = move(state, 11, 1);
    expect(move(state, 90, 80)).toBe(state);
  });
});

describe("robot", () => {
  it("only makes legal moves, through a whole game", () => {
    let state = gameReducer(newGameState("robot", 3), { type: "ready" });
    for (let i = 0; i < 300 && state.phase === "play"; i++) {
      const next = gameReducer(state, robotAction(state));
      expect(next).not.toBe(state);
      state = next;
    }
  });

  it("chooses without peeking at hidden pieces", () => {
    const pieces = { 0: piece("blue", "flag"), 40: piece("blue", "captain") };
    const state = (kind: Kind) =>
      playing({ ...pieces, 50: piece("red", kind) }, { mode: "robot", turn: "blue" });
    expect(robotAction(state("marshal"))).toEqual(robotAction(state("spy")));
    expect(LAKES).not.toContain(50);
  });
});

describe("saved game", () => {
  it("round-trips and rejects corrupt data", () => {
    const store = memoryStore();
    const state = newGameState("robot", 9);
    saveGame(state, store);
    expect(loadGame(store)).toEqual(state);
    store.setItem(ARMY_CAPTURE_KEY, '{"board":[]}');
    expect(loadGame(store)).toBeNull();
  });
});

describe("activity log", () => {
  it("names squares by column letter and row number", () => {
    expect([squareName(90), squareName(9)]).toEqual(["A1", "J10"]);
  });

  it("never names a hidden piece in a quiet move", () => {
    const state = playing({ 0: piece("blue", "scout"), 90: piece("red", "major") });
    const after = move(state, 90, 80);
    const text = armyCaptureLog.describe({ from: 90, to: 80, type: "move" }, state, after);
    expect(text).toBe("Red moved A1 to A2");
  });
});
