// Pure sync logic: diff local tasks against the last synced state and merge server changes.
// Per-task last-write-wins, deletes as tombstones. Search: "delta sync", "LWW register".
import { isValidTask } from "./storage";
import type { TodoTask } from "./types";

/** Matches `TaskChange` in packages/markwiemer-api */
export interface TaskChange {
  id: string;
  updatedAt: number;
  deleted: boolean;
  task: TodoTask | null;
}

/** Last state confirmed by the server, by task ID */
export type SyncBase = Record<string, TodoTask>;

function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, inner) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => a.localeCompare(b)))
      : inner,
  );
}

const sameTask = (a: TodoTask | undefined, b: TodoTask | undefined) =>
  a === b || (a !== undefined && b !== undefined && stableStringify(a) === stableStringify(b));

/** Local changes since the last sync, stamped with `now` */
export function diffTasks(local: TodoTask[], base: SyncBase, now: number): TaskChange[] {
  const localIds = new Set(local.map((task) => task.id));
  const changed = local
    .filter((task) => !sameTask(task, base[task.id]))
    .map((task) => ({ id: task.id, updatedAt: now, deleted: false, task }));
  const deleted = Object.keys(base)
    .filter((id) => !localIds.has(id))
    .map((id) => ({ id, updatedAt: now, deleted: true, task: null }));
  return [...changed, ...deleted];
}

export interface ApplyRemoteInput {
  /** Local tasks when the request started */
  sent: TodoTask[];
  /** Local tasks now, which may include edits made during the request */
  current: TodoTask[];
  base: SyncBase;
  remote: TaskChange[];
}

export function applyRemoteChanges({ sent, current, base, remote }: ApplyRemoteInput): {
  tasks: TodoTask[];
  base: SyncBase;
} {
  const sentById = new Map(sent.map((task) => [task.id, task]));
  const tasks = new Map(current.map((task) => [task.id, task]));
  const nextBase: SyncBase = { ...base };

  for (const change of remote) {
    if (!change.deleted && !isValidTask(change.task)) {
      console.error("[todo] Skipped an invalid task from sync.", change);
      continue;
    }
    const remoteTask = change.deleted ? undefined : (change.task ?? undefined);
    if (remoteTask) nextBase[change.id] = remoteTask;
    else delete nextBase[change.id];

    const editedDuringRequest = !sameTask(tasks.get(change.id), sentById.get(change.id));
    if (editedDuringRequest) continue;
    if (remoteTask) tasks.set(change.id, remoteTask);
    else tasks.delete(change.id);
  }

  return {
    tasks: [...tasks.values()].sort((a, b) => a.position - b.position),
    base: nextBase,
  };
}
