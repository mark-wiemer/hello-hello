import type { TaskChange } from "./repository";

export const limits = {
  maxBodyBytes: 512 * 1024,
  maxChangesPerRequest: 500,
  maxTaskBytes: 4 * 1024,
  maxIdLength: 100,
  maxTasksPerUser: 5000,
} as const;

export interface SyncRequest {
  /** Last cursor the client received, 0 for a full pull */
  cursor: number;
  changes: TaskChange[];
}

export type ParseResult = { ok: true; value: SyncRequest } | { ok: false; error: string };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function parseChange(value: unknown): TaskChange | string {
  if (!isObject(value)) return "Each change must be an object.";
  const { id, updatedAt, deleted, task } = value;
  if (typeof id !== "string" || id.length === 0 || id.length > limits.maxIdLength) {
    return `Each change needs an "id" of 1 to ${limits.maxIdLength} characters.`;
  }
  if (typeof updatedAt !== "number" || !Number.isFinite(updatedAt)) {
    return 'Each change needs a numeric "updatedAt".';
  }
  if (typeof deleted !== "boolean") return 'Each change needs a boolean "deleted".';
  if (deleted) {
    if (task !== null) return 'Deleted changes must have "task" set to null.';
    return { id, updatedAt, deleted, task: null };
  }
  if (!isObject(task)) return 'Each change needs a "task" object.';
  if (task.id !== id) return 'Each "task.id" must match its change "id".';
  if (new TextEncoder().encode(JSON.stringify(task)).length > limits.maxTaskBytes) {
    return `Each task must be at most ${limits.maxTaskBytes} bytes.`;
  }
  return { id, updatedAt, deleted, task };
}

export function parseSyncRequest(body: unknown): ParseResult {
  if (!isObject(body)) return { ok: false, error: "Body must be a JSON object." };
  const { cursor, changes } = body;
  if (typeof cursor !== "number" || !Number.isSafeInteger(cursor) || cursor < 0) {
    return { ok: false, error: '"cursor" must be a non-negative integer.' };
  }
  if (!Array.isArray(changes)) return { ok: false, error: '"changes" must be an array.' };
  if (changes.length > limits.maxChangesPerRequest) {
    return { ok: false, error: `Send at most ${limits.maxChangesPerRequest} changes at once.` };
  }
  const parsed: TaskChange[] = [];
  for (const value of changes) {
    const change = parseChange(value);
    if (typeof change === "string") return { ok: false, error: change };
    parsed.push(change);
  }
  if (new Set(parsed.map((change) => change.id)).size !== parsed.length) {
    return { ok: false, error: "Each change must have a unique id." };
  }
  return { ok: true, value: { cursor, changes: parsed } };
}
