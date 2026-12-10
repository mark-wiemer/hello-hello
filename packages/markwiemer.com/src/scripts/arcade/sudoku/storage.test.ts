/** @file Tests for saving and loading the Sudoku game in progress. */
import { beforeEach, expect, it } from "vitest";

import { memoryStore, type KeyValueStore } from "../store";

import { newGameState } from "./game";
import { SUDOKU_KEY, loadGame, saveGame } from "./storage";
import { generatePuzzle } from "./sudoku";
import { createRng } from "../test-utils/seeded-rng";

let store: KeyValueStore;
beforeEach(() => {
  store = memoryStore();
});

it("round-trips a saved game", () => {
  const state = newGameState(generatePuzzle("easy", createRng(3)), "easy");
  saveGame(state, store);
  expect(loadGame(store)).toEqual(state);
});

it("returns null when nothing is saved", () => {
  expect(loadGame(store)).toBeNull();
});

it("returns null for corrupt data", () => {
  store.setItem(SUDOKU_KEY, "{not json");
  expect(loadGame(store)).toBeNull();
});

it("returns null for data with the wrong shape", () => {
  store.setItem(SUDOKU_KEY, JSON.stringify({ board: [1] }));
  expect(loadGame(store)).toBeNull();
});

function savedWith(changes: Record<string, unknown>) {
  const state = newGameState(generatePuzzle("easy", createRng(3)), "easy");
  return store.setItem(SUDOKU_KEY, JSON.stringify({ ...state, ...changes }));
}

it.each([
  ["a digit above 9", { board: new Array(81).fill(10) }],
  ["a negative digit", { board: new Array(81).fill(-1) }],
  ["an unknown difficulty", { difficulty: "expert" }],
  ["a selection off the board", { selected: 81 }],
  ["a fractional selection", { selected: 1.5 }],
  ["notes with bits outside 1 to 9", { notes: new Array(81).fill(1) }],
])("returns null for a saved game with %s", (_, changes) => {
  savedWith(changes);
  expect(loadGame(store)).toBeNull();
});

it("returns null when the board has overwritten a given", () => {
  const state = newGameState(generatePuzzle("easy", createRng(3)), "easy");
  const given = state.puzzle.findIndex((value) => value !== 0);
  const board = [...state.board];
  board[given] = (board[given] % 9) + 1;
  savedWith({ ...state, board });
  expect(loadGame(store)).toBeNull();
});

it("keeps a saved selection and notes mode", () => {
  savedWith({ selected: 40, notesMode: true });
  expect(loadGame(store)).toMatchObject({ selected: 40, notesMode: true });
});
