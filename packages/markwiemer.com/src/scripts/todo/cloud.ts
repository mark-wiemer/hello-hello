// Syncs a logged-in user's tasks with packages/markwiemer-api every 30 seconds.
// Loaded only when `PUBLIC_AUTH_ENABLED` is true.
import { PUBLIC_TODO_API_URL } from "astro:env/client";
import { getUser } from "../auth";
import { todoCopy } from "./copy";
import { loadTasks, saveTasksToStorage, storageKey } from "./storage";
import { applyRemoteChanges, diffTasks, type SyncBase, type TaskChange } from "./sync";

export const syncIntervalMs = 30_000;

interface SyncState {
  cursor: number;
  base: SyncBase;
}

export interface CloudTodos {
  /** Where this user's tasks live in localStorage */
  storageKey: string;
  /** Syncs now, then every 30 seconds and when the page is hidden */
  start(): void;
}

export interface CloudTodosOptions {
  /** Called after server changes are saved to localStorage */
  onTasksChanged: () => void;
  onError: (message: string) => void;
}

/** Returns null when logged out or when no API is configured */
export async function createCloudTodos({
  onTasksChanged,
  onError,
}: CloudTodosOptions): Promise<CloudTodos | null> {
  const apiUrl = PUBLIC_TODO_API_URL;
  const user = await getUser();
  if (!user || !apiUrl) return null;

  const userStorageKey = `${storageKey}.user.${user.profile.iss}|${user.profile.sub}`;
  const stateKey = `${userStorageKey}.sync`;

  // First login on this device: start from this device's tasks so they merge into the account
  if (localStorage.getItem(userStorageKey) === null) {
    const anonymous = loadTasks(storageKey);
    if (!anonymous.error) saveTasksToStorage(userStorageKey, anonymous.tasks);
  }

  const readState = (): SyncState => {
    try {
      const parsed = JSON.parse(localStorage.getItem(stateKey) ?? "null") as SyncState | null;
      if (parsed && Number.isSafeInteger(parsed.cursor) && parsed.base) return parsed;
    } catch (error) {
      console.error("[todo] Could not read sync state.", error);
    }
    return { cursor: 0, base: {} };
  };

  let syncing = false;

  async function syncNow(keepalive = false): Promise<void> {
    if (syncing) return;
    syncing = true;
    try {
      const currentUser = await getUser();
      if (!currentUser) {
        onError(todoCopy.sync.loggedOut);
        return;
      }
      const state = readState();
      const sent = loadTasks(userStorageKey);
      if (sent.error) {
        onError(sent.error);
        return;
      }
      const changes = diffTasks(sent.tasks, state.base, Date.now());
      const response = await fetch(`${apiUrl}/v1/sync`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${currentUser.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ cursor: state.cursor, changes }),
        keepalive,
      });
      if (response.status === 401) {
        onError(todoCopy.sync.loggedOut);
        return;
      }
      if (!response.ok) throw new Error(`Sync failed with HTTP ${response.status}.`);
      const body = (await response.json()) as { changes: TaskChange[]; cursor: number };

      const current = loadTasks(userStorageKey).tasks;
      const result = applyRemoteChanges({
        sent: sent.tasks,
        current,
        base: state.base,
        remote: body.changes,
      });
      localStorage.setItem(stateKey, JSON.stringify({ cursor: body.cursor, base: result.base }));
      if (body.changes.length > 0) {
        saveTasksToStorage(userStorageKey, result.tasks);
        onTasksChanged();
      }
    } catch (error) {
      console.error("[todo] Could not sync tasks.", error);
      onError(todoCopy.sync.failed);
    } finally {
      syncing = false;
    }
  }

  function start() {
    window.setInterval(() => void syncNow(), syncIntervalMs);
    // Push pending edits when the user leaves or switches tabs
    document.addEventListener("visibilitychange", () => {
      void syncNow(document.visibilityState === "hidden");
    });
    void syncNow();
  }

  return { storageKey: userStorageKey, start };
}
