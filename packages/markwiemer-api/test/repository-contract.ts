import { describe, expect, test } from "vitest";
import type { TaskChange, TaskRepository, UserKey } from "../src/repository";

const alice: UserKey = { iss: "https://idp.example", sub: "alice" };
const bob: UserKey = { iss: "https://idp.example", sub: "bob" };
const aliceElsewhere: UserKey = { iss: "https://other.example", sub: "alice" };

function change(id: string, updatedAt: number, title = id): TaskChange {
  return { id, updatedAt, deleted: false, task: { id, title } };
}

/** Behavior every TaskRepository adapter must have */
export function describeTaskRepository(name: string, create: () => Promise<TaskRepository>) {
  describe(`${name} TaskRepository`, () => {
    test("returns nothing for a new user", async () => {
      const repo = await create();
      expect(await repo.changesSince(alice, 0)).toEqual({ changes: [], cursor: 0 });
      expect(await repo.countTasks(alice)).toBe(0);
    });

    test("returns applied changes and advances the cursor", async () => {
      const repo = await create();
      await repo.applyChanges(alice, [change("a", 1), change("b", 2)]);
      const page = await repo.changesSince(alice, 0);
      expect(page.changes).toEqual([change("a", 1), change("b", 2)]);
      expect(page.cursor).toBeGreaterThan(0);
      expect(await repo.changesSince(alice, page.cursor)).toEqual({
        changes: [],
        cursor: page.cursor,
      });
    });

    test("keeps the newest write per task", async () => {
      const repo = await create();
      await repo.applyChanges(alice, [change("a", 5, "new")]);
      await repo.applyChanges(alice, [change("a", 4, "old"), change("a", 5, "tie")]);
      const { changes } = await repo.changesSince(alice, 0);
      expect(changes).toEqual([change("a", 5, "new")]);
    });

    test("returns only changes after the cursor", async () => {
      const repo = await create();
      await repo.applyChanges(alice, [change("a", 1)]);
      const { cursor } = await repo.changesSince(alice, 0);
      await repo.applyChanges(alice, [change("b", 2), change("a", 3, "edited")]);
      const page = await repo.changesSince(alice, cursor);
      expect(page.changes).toEqual([change("b", 2), change("a", 3, "edited")]);
    });

    test("stores deletes as tombstones and doesn't count them", async () => {
      const repo = await create();
      await repo.applyChanges(alice, [change("a", 1), change("b", 1)]);
      const tombstone = { id: "a", updatedAt: 2, deleted: true, task: null };
      await repo.applyChanges(alice, [tombstone]);
      expect((await repo.changesSince(alice, 0)).changes).toContainEqual(tombstone);
      expect(await repo.countTasks(alice)).toBe(1);
    });

    test("isolates users by issuer and subject", async () => {
      const repo = await create();
      await repo.applyChanges(alice, [change("a", 1)]);
      expect((await repo.changesSince(bob, 0)).changes).toEqual([]);
      expect((await repo.changesSince(aliceElsewhere, 0)).changes).toEqual([]);
    });
  });
}
