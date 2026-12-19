/** @file Tests for running validation tasks in parallel. */
import { describe, expect, it } from "vitest";

import { runTasks, summarize, type Task } from "./run-tasks.ts";

/** Runs the tasks, failing the named ones, and returns what started and how each task ended */
async function run(tasks: Task[], failing: string[] = []) {
  const started: string[] = [];
  const results = await runTasks(tasks, async (name) => {
    started.push(name);
    return !failing.includes(name);
  });
  return { started, statuses: Object.fromEntries(results.map((r) => [r.name, r.status])) };
}

describe("runTasks", () => {
  it("starts independent tasks without waiting for each other", () => {
    const started: string[] = [];
    void runTasks([{ name: "a" }, { name: "b" }], (name) => {
      started.push(name);
      return new Promise<boolean>(() => {});
    });
    expect(started).toEqual(["a", "b"]);
  });

  it("keeps running other tasks after one fails", async () => {
    const { statuses } = await run([{ name: "a" }, { name: "b" }], ["a"]);
    expect(statuses).toEqual({ a: "failed", b: "passed" });
  });

  it("starts a task after the tasks it needs", async () => {
    const { started } = await run([{ name: "e2e", needs: ["build"] }, { name: "build" }]);
    expect(started).toEqual(["build", "e2e"]);
  });

  it("skips a task when a task it needs fails", async () => {
    const { statuses } = await run([{ name: "build" }, { name: "e2e", needs: ["build"] }], ["build"]);
    expect(statuses.e2e).toBe("skipped");
  });

  it("fails a task that throws", async () => {
    const results = await runTasks([{ name: "a" }], () => Promise.reject(new Error("no npm")));
    expect(results[0].status).toBe("failed");
  });

  it("rejects a need that names no task", async () => {
    await expect(run([{ name: "a", needs: ["missing"] }])).rejects.toThrow("missing");
  });

  it("rejects tasks that need each other", async () => {
    const tasks = [
      { name: "a", needs: ["b"] },
      { name: "b", needs: ["a"] },
    ];
    await expect(run(tasks)).rejects.toThrow("cycle");
  });
});

describe("summarize", () => {
  it("lists each task with its status and duration", () => {
    const summary = summarize([{ name: "build", status: "passed", ms: 1540 }]);
    expect(summary).toBe("passed   1.5s  build");
  });
});
