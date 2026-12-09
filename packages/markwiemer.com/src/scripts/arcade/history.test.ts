/** @file Tests for the game-agnostic undo and redo history. */
import { it, expect, vi } from "vitest";
import { createHistory, historyReducer } from "./history";

type State = { count: number; cursor: number };
type Action = { type: "add"; n: number } | { type: "move"; to: number } | { type: "noop" };

const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "add":
      return { ...state, count: state.count + action.n };
    case "move":
      return { ...state, cursor: action.to };
    case "noop":
      return state;
  }
};

const step = historyReducer<State, Action>(reducer, {
  describe: (action) => (action.type === "add" ? `Added ${action.n}` : action.type),
  isLogged: (action) => action.type !== "move",
});

const start = () => createHistory<State, Action>({ count: 0, cursor: 0 });

it("applies actions and logs a description for each", () => {
  let h = step(start(), { type: "do", action: { type: "add", n: 2 } });
  h = step(h, { type: "do", action: { type: "add", n: 3 } });
  expect(h.present.count).toBe(5);
  expect(h.past.map((s) => s.entry.description)).toEqual(["Added 2", "Added 3"]);
});

it("undoes and redoes in order", () => {
  let h = step(start(), { type: "do", action: { type: "add", n: 2 } });
  h = step(h, { type: "do", action: { type: "add", n: 3 } });
  h = step(h, { type: "undo" });
  expect(h.present.count).toBe(2);
  expect(h.future.map((s) => s.entry.description)).toEqual(["Added 3"]);
  h = step(h, { type: "undo" });
  expect(h.present.count).toBe(0);
  h = step(h, { type: "redo" });
  h = step(h, { type: "redo" });
  expect(h.present.count).toBe(5);
  expect(h.future).toHaveLength(0);
});

it("clears redo after a new logged action", () => {
  let h = step(start(), { type: "do", action: { type: "add", n: 2 } });
  h = step(h, { type: "undo" });
  h = step(h, { type: "do", action: { type: "add", n: 7 } });
  expect(h.future).toHaveLength(0);
  expect(h.present.count).toBe(7);
});

it("skips logging when the reducer returns the same state", () => {
  const h0 = start();
  expect(step(h0, { type: "do", action: { type: "noop" } })).toBe(h0);
});

it("applies unlogged actions without touching undo or redo", () => {
  let h = step(start(), { type: "do", action: { type: "add", n: 1 } });
  h = step(h, { type: "undo" });
  h = step(h, { type: "do", action: { type: "move", to: 4 } });
  expect(h.present.cursor).toBe(4);
  expect(h.past).toHaveLength(0);
  expect(h.future).toHaveLength(1);
});

it("ignores undo and redo when there is nothing to do", () => {
  const h0 = start();
  expect(step(h0, { type: "undo" })).toBe(h0);
  expect(step(h0, { type: "redo" })).toBe(h0);
});

it("gives each entry a unique id", () => {
  let h = step(start(), { type: "do", action: { type: "add", n: 1 } });
  h = step(h, { type: "undo" });
  h = step(h, { type: "do", action: { type: "add", n: 1 } });
  h = step(h, { type: "do", action: { type: "add", n: 1 } });
  const ids = h.past.map((s) => s.entry.id);
  expect(new Set(ids).size).toBe(ids.length);
});

it("keeps at most `limit` undo steps", () => {
  const limited = historyReducer<State, Action>(reducer, { describe: () => "x", limit: 2 });
  let h = start();
  for (let i = 0; i < 5; i++) h = limited(h, { type: "do", action: { type: "add", n: 1 } });
  expect(h.past).toHaveLength(2);
  expect(h.present.count).toBe(5);
});

it("resets to a new state with an empty log", () => {
  let h = step(start(), { type: "do", action: { type: "add", n: 1 } });
  h = step(h, { type: "reset", state: { count: 9, cursor: 0 } });
  expect(h.present.count).toBe(9);
  expect(h.past).toHaveLength(0);
  expect(h.future).toHaveLength(0);
});

it("passes the state before and after to describe", () => {
  const describe = vi.fn(() => "x");
  const traced = historyReducer<State, Action>(reducer, { describe });
  traced(start(), { type: "do", action: { type: "add", n: 2 } });
  expect(describe).toHaveBeenCalledWith(
    { type: "add", n: 2 },
    { count: 0, cursor: 0 },
    { count: 2, cursor: 0 },
  );
});

it("doesn't describe unlogged or no-op actions", () => {
  const describe = vi.fn(() => "x");
  const traced = historyReducer<State, Action>(reducer, {
    describe,
    isLogged: (action) => action.type !== "move",
  });
  traced(start(), { type: "do", action: { type: "move", to: 1 } });
  traced(start(), { type: "do", action: { type: "noop" } });
  expect(describe).not.toHaveBeenCalled();
});

it("keeps 500 undo steps by default", () => {
  const plain = historyReducer<State, Action>(reducer, { describe: () => "x" });
  let h = start();
  for (let i = 0; i < 510; i++) h = plain(h, { type: "do", action: { type: "add", n: 1 } });
  expect(h.past).toHaveLength(500);
  expect(h.past[0].state.count).toBe(10);
});

it("can undo everything back to the start and redo it all", () => {
  let h = start();
  for (const n of [1, 2, 3]) h = step(h, { type: "do", action: { type: "add", n } });
  for (let i = 0; i < 5; i++) h = step(h, { type: "undo" });
  expect(h.present.count).toBe(0);
  for (let i = 0; i < 5; i++) h = step(h, { type: "redo" });
  expect(h.present.count).toBe(6);
  expect(h.past.map((s) => s.entry.description)).toEqual(["Added 1", "Added 2", "Added 3"]);
});

it("never mutates earlier histories", () => {
  const h1 = step(start(), { type: "do", action: { type: "add", n: 1 } });
  const snapshot = JSON.stringify(h1);
  step(h1, { type: "do", action: { type: "add", n: 1 } });
  step(h1, { type: "undo" });
  expect(JSON.stringify(h1)).toBe(snapshot);
});
