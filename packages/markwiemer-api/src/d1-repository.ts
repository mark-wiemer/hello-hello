import type { ChangesPage, TaskChange, TaskRepository, UserKey } from "./repository";

interface TaskRow {
  id: string;
  data: string | null;
  updated_at: number;
  deleted: number;
  rev: number;
}

// D1 runs writes one at a time and `batch` is a transaction, so MAX(rev) + 1 is unique per user
// https://developers.cloudflare.com/d1/worker-api/d1-database/#batch
const upsertSql = `
INSERT INTO tasks (user_iss, user_sub, id, data, updated_at, deleted, rev)
VALUES (?1, ?2, ?3, ?4, ?5, ?6,
  (SELECT COALESCE(MAX(rev), 0) + 1 FROM tasks WHERE user_iss = ?1 AND user_sub = ?2))
ON CONFLICT (user_iss, user_sub, id) DO UPDATE SET
  data = excluded.data,
  updated_at = excluded.updated_at,
  deleted = excluded.deleted,
  rev = excluded.rev
WHERE excluded.updated_at > tasks.updated_at`;

/** D1 adapter. Every query filters on the user. */
export class D1TaskRepository implements TaskRepository {
  constructor(private readonly db: D1Database) {}

  async applyChanges(user: UserKey, changes: TaskChange[]) {
    if (changes.length === 0) return;
    const statement = this.db.prepare(upsertSql);
    await this.db.batch(
      changes.map((change) =>
        statement.bind(
          user.iss,
          user.sub,
          change.id,
          change.task ? JSON.stringify(change.task) : null,
          change.updatedAt,
          change.deleted ? 1 : 0,
        ),
      ),
    );
  }

  async changesSince(user: UserKey, cursor: number): Promise<ChangesPage> {
    const { results } = await this.db
      .prepare(
        `SELECT id, data, updated_at, deleted, rev FROM tasks
         WHERE user_iss = ?1 AND user_sub = ?2 AND rev > ?3 ORDER BY rev`,
      )
      .bind(user.iss, user.sub, cursor)
      .all<TaskRow>();
    return {
      changes: results.map((row) => ({
        id: row.id,
        updatedAt: row.updated_at,
        deleted: row.deleted === 1,
        task: row.data === null ? null : (JSON.parse(row.data) as Record<string, unknown>),
      })),
      cursor: results.at(-1)?.rev ?? cursor,
    };
  }

  async countTasks(user: UserKey) {
    const count = await this.db
      .prepare(
        "SELECT COUNT(*) AS count FROM tasks WHERE user_iss = ?1 AND user_sub = ?2 AND deleted = 0",
      )
      .bind(user.iss, user.sub)
      .first<number>("count");
    return count ?? 0;
  }
}
