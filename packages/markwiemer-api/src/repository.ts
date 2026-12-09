// Storage port: routes depend on this interface, not on D1.
// https://en.wikipedia.org/wiki/Hexagonal_architecture_(software)

/** A user is identified by issuer + subject, per OIDC Core section 5.7 */
export interface UserKey {
  iss: string;
  sub: string;
}

export interface TaskChange {
  id: string;
  /** Client time in ms since epoch. Newer wins. */
  updatedAt: number;
  deleted: boolean;
  /** Task JSON, opaque to the API. `null` when deleted. */
  task: Record<string, unknown> | null;
}

export interface ChangesPage {
  changes: TaskChange[];
  /** Highest revision returned, or the input cursor if there were no changes */
  cursor: number;
}

export interface TaskRepository {
  /** Upserts each change unless the stored copy is at least as new (last-write-wins) */
  applyChanges(user: UserKey, changes: TaskChange[]): Promise<void>;
  /** All changes with a revision greater than `cursor` */
  changesSince(user: UserKey, cursor: number): Promise<ChangesPage>;
  /** Number of tasks, excluding tombstones */
  countTasks(user: UserKey): Promise<number>;
}

interface StoredChange extends TaskChange {
  rev: number;
}

/** In-memory adapter for tests */
export class MemoryTaskRepository implements TaskRepository {
  readonly #rows = new Map<string, Map<string, StoredChange>>();

  #userRows(user: UserKey) {
    const key = JSON.stringify([user.iss, user.sub]);
    let rows = this.#rows.get(key);
    if (!rows) this.#rows.set(key, (rows = new Map()));
    return rows;
  }

  async applyChanges(user: UserKey, changes: TaskChange[]) {
    const rows = this.#userRows(user);
    for (const change of changes) {
      const existing = rows.get(change.id);
      if (existing && existing.updatedAt >= change.updatedAt) continue;
      const rev = Math.max(0, ...[...rows.values()].map((row) => row.rev)) + 1;
      rows.set(change.id, { ...change, rev });
    }
  }

  async changesSince(user: UserKey, cursor: number) {
    const rows = [...this.#userRows(user).values()]
      .filter((row) => row.rev > cursor)
      .sort((a, b) => a.rev - b.rev);
    return {
      changes: rows.map(({ rev: _rev, ...change }) => change),
      cursor: rows.at(-1)?.rev ?? cursor,
    };
  }

  async countTasks(user: UserKey) {
    return [...this.#userRows(user).values()].filter((row) => !row.deleted).length;
  }
}
