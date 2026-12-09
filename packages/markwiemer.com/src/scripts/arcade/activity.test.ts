/** @file Tests for activity log helpers shared by every game page. */
import { describe, expect, it } from "vitest";

import { historyShortcut, listEntries } from "./activity";
import { createHistory, historyReducer } from "./history";

const reduce = historyReducer((state: number, action: number) => state + action, {
  describe: (action) => `Added ${action}`,
});

describe("listEntries", () => {
  it("lists done entries oldest first, then undone entries next redo first", () => {
    let history = createHistory<number, number>(0);
    history = reduce(history, { action: 1, type: "do" });
    history = reduce(history, { action: 2, type: "do" });
    history = reduce(history, { action: 3, type: "do" });
    history = reduce(history, { type: "undo" });
    expect(listEntries(history)).toEqual([
      { description: "Added 1", id: 1, undone: false },
      { description: "Added 2", id: 2, undone: false },
      { description: "Added 3", id: 3, undone: true },
    ]);
  });
});

describe("historyShortcut", () => {
  const key = (key: string, mods: Partial<KeyboardEvent> = {}) =>
    historyShortcut({
      altKey: false,
      ctrlKey: false,
      key,
      metaKey: false,
      shiftKey: false,
      ...mods,
    });

  it("maps Ctrl or Cmd with Z to undo", () => {
    expect(key("z", { ctrlKey: true })).toBe("undo");
    expect(key("Z", { metaKey: true })).toBe("undo");
  });

  it("maps Ctrl with Y, or Ctrl or Cmd with Shift and Z, to redo", () => {
    expect(key("y", { ctrlKey: true })).toBe("redo");
    expect(key("Z", { ctrlKey: true, shiftKey: true })).toBe("redo");
    expect(key("z", { metaKey: true, shiftKey: true })).toBe("redo");
  });

  it("ignores plain keys and Alt combinations", () => {
    expect(key("z")).toBeNull();
    expect(key("z", { altKey: true, ctrlKey: true })).toBeNull();
  });
});
