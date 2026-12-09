/**
 * @file Key-value storage shared by Katherine's Arcade.
 * Pages pass `localStorage`; tests pass `memoryStore()`.
 */

/** The subset of the Web Storage API the arcade uses. */
export type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Prefix for every key the arcade writes, so it never collides with other pages. */
export const STORE_PREFIX = "katherines-arcade/";

/** An in-memory store for tests and for browsers that block `localStorage`. */
export function memoryStore(): KeyValueStore {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

/** `localStorage` when the browser allows it, else an in-memory store. */
export function browserStore(): KeyValueStore {
  try {
    const probe = `${STORE_PREFIX}probe`;
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    console.debug("[arcade] localStorage unavailable, progress lasts until the tab closes");
    return memoryStore();
  }
}
