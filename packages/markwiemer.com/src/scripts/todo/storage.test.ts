import { describe, expect, it } from "vitest";
import { parseTaskExport, serializeTaskExport } from "./storage";
import type { TodoTask } from "./types";

const tasks: TodoTask[] = [
  {
    hiddenReason: "completed",
    hiddenUntil: "2099-01-01T00:00:00.000Z",
    id: "second",
    position: 1,
    recurrence: { interval: 1, unit: "days" },
    title: "Second task",
  },
  {
    hiddenReason: null,
    hiddenUntil: null,
    id: "first",
    position: 0,
    recurrence: { interval: 2, unit: "weeks" },
    title: "First task",
  },
];

describe("todo task export", () => {
  it("serializes and restores tasks in their display order", () => {
    const serialized = serializeTaskExport(tasks);
    const result = parseTaskExport(serialized);

    expect(result).toEqual({ error: null, tasks: [tasks[1], tasks[0]] });
    expect(JSON.parse(serialized)).toMatchObject({
      format: "markwiemer.todo.tasks",
      tasks,
      version: 1,
    });
  });

  it("rejects malformed, unsupported, or invalid task data", () => {
    for (const contents of [
      "{",
      JSON.stringify({ format: "other", tasks, version: 1 }),
      JSON.stringify({ format: "markwiemer.todo.tasks", tasks, version: 2 }),
      JSON.stringify({
        format: "markwiemer.todo.tasks",
        tasks: [{ ...tasks[0], recurrence: { interval: 100, unit: "days" } }],
        version: 1,
      }),
    ]) {
      expect(parseTaskExport(contents)).toMatchObject({
        error: expect.any(String),
        tasks: [],
      });
    }
  });

  it("rejects duplicate task IDs", () => {
    const contents = serializeTaskExport([tasks[0]!, { ...tasks[0]!, position: 2 }]);

    expect(parseTaskExport(contents)).toMatchObject({
      error: expect.any(String),
      tasks: [],
    });
  });
});
