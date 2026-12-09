import { describe, expect, it } from "vitest";
import { applyRemoteChanges, diffTasks, type TaskChange } from "./sync";
import type { TodoTask } from "./types";

function task(id: string, title = id, position = 0): TodoTask {
  return {
    id,
    title,
    recurrence: { interval: 1, unit: "days" },
    position,
    hiddenUntil: null,
    hiddenReason: null,
  };
}

const live = (t: TodoTask, updatedAt = 1): TaskChange => ({
  id: t.id,
  updatedAt,
  deleted: false,
  task: t,
});
const tombstone = (id: string, updatedAt = 1): TaskChange => ({
  id,
  updatedAt,
  deleted: true,
  task: null,
});

describe("diffTasks", () => {
  it("finds no changes when local matches the last synced state", () => {
    const tasks = [task("a"), task("b")];
    expect(diffTasks(tasks, { a: task("a"), b: task("b") }, 5)).toEqual([]);
  });

  it("ignores key order", () => {
    const { title, ...rest } = task("a");
    expect(diffTasks([{ ...rest, title } as TodoTask], { a: task("a") }, 5)).toEqual([]);
  });

  it("sends added, edited, and deleted tasks with the given time", () => {
    const base = { a: task("a"), b: task("b") };
    const local = [task("a", "edited"), task("c")];
    expect(diffTasks(local, base, 5)).toEqual([
      live(task("a", "edited"), 5),
      live(task("c"), 5),
      tombstone("b", 5),
    ]);
  });
});

describe("applyRemoteChanges", () => {
  it("adds, updates, and removes tasks from the server", () => {
    const sent = [task("a"), task("b")];
    const result = applyRemoteChanges({
      sent,
      current: sent,
      base: { a: task("a"), b: task("b") },
      remote: [live(task("a", "from phone")), tombstone("b"), live(task("c"))],
    });
    expect(result.tasks).toEqual([task("a", "from phone"), task("c")]);
    expect(result.base).toEqual({ a: task("a", "from phone"), c: task("c") });
  });

  it("keeps edits made while the request was in flight", () => {
    const sent = [task("a")];
    const result = applyRemoteChanges({
      sent,
      current: [task("a", "typed during sync")],
      base: {},
      remote: [live(task("a"))],
    });
    expect(result.tasks).toEqual([task("a", "typed during sync")]);
    // The edit differs from the new base, so the next sync sends it
    expect(result.base).toEqual({ a: task("a") });
  });

  it("keeps tasks added while the request was in flight", () => {
    const result = applyRemoteChanges({
      sent: [],
      current: [task("new")],
      base: {},
      remote: [live(task("other"))],
    });
    expect(result.tasks.map((t) => t.id)).toEqual(["new", "other"]);
  });

  it("doesn't mark unconfirmed local changes as synced", () => {
    const sent = [task("a", "mine")];
    const result = applyRemoteChanges({ sent, current: sent, base: { a: task("a") }, remote: [] });
    expect(result.tasks).toEqual(sent);
    expect(result.base).toEqual({ a: task("a") });
  });

  it("skips invalid tasks from the server", () => {
    const result = applyRemoteChanges({
      sent: [],
      current: [],
      base: {},
      remote: [{ id: "x", updatedAt: 1, deleted: false, task: { id: "x" } as unknown as TodoTask }],
    });
    expect(result).toEqual({ tasks: [], base: {} });
  });

  it("sorts tasks by position", () => {
    const result = applyRemoteChanges({
      sent: [],
      current: [task("a", "a", 1)],
      base: {},
      remote: [live(task("b", "b", 0))],
    });
    expect(result.tasks.map((t) => t.id)).toEqual(["b", "a"]);
  });
});
