import { describe, expect, test } from "vitest";
import { limits, parseSyncRequest } from "../src/sync-request";

const task = { id: "a", title: "Water plants" };
const valid = {
  cursor: 0,
  changes: [
    { id: "a", updatedAt: 1, deleted: false, task },
    { id: "b", updatedAt: 2, deleted: true, task: null },
  ],
};

describe("parseSyncRequest", () => {
  test("accepts a valid request", () => {
    expect(parseSyncRequest(valid)).toEqual({ ok: true, value: valid });
  });

  test.each([
    ["non-object body", "nope"],
    ["missing cursor", { changes: [] }],
    ["negative cursor", { cursor: -1, changes: [] }],
    ["fractional cursor", { cursor: 1.5, changes: [] }],
    ["non-array changes", { cursor: 0, changes: {} }],
    ["empty id", { cursor: 0, changes: [{ ...valid.changes[0], id: "" }] }],
    ["long id", { cursor: 0, changes: [{ ...valid.changes[0], id: "x".repeat(101) }] }],
    ["non-finite updatedAt", { cursor: 0, changes: [{ ...valid.changes[0], updatedAt: null }] }],
    ["live change without task", { cursor: 0, changes: [{ ...valid.changes[0], task: null }] }],
    ["array task", { cursor: 0, changes: [{ ...valid.changes[0], task: [] }] }],
    ["tombstone with task", { cursor: 0, changes: [{ ...valid.changes[1], task }] }],
    ["task id mismatch", { cursor: 0, changes: [{ ...valid.changes[0], id: "z" }] }],
    [
      "duplicate ids",
      { cursor: 0, changes: [valid.changes[0], { ...valid.changes[0], updatedAt: 3 }] },
    ],
    [
      "too many changes",
      {
        cursor: 0,
        changes: Array.from({ length: limits.maxChangesPerRequest + 1 }, (_, i) => ({
          id: `t${i}`,
          updatedAt: 1,
          deleted: true,
          task: null,
        })),
      },
    ],
    [
      "oversized task",
      {
        cursor: 0,
        changes: [
          { ...valid.changes[0], task: { ...task, title: "x".repeat(limits.maxTaskBytes) } },
        ],
      },
    ],
  ])("rejects %s", (_name, body) => {
    expect(parseSyncRequest(body).ok).toBe(false);
  });
});
