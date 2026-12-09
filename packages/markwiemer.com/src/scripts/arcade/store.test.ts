/** @file Tests for the arcade's key-value store helpers. */
import { describe, expect, it } from "vitest";

import { browserStore, memoryStore } from "./store";

describe("memoryStore", () => {
  it("round-trips and removes values", () => {
    const store = memoryStore();
    expect(store.getItem("a")).toBeNull();
    store.setItem("a", "1");
    expect(store.getItem("a")).toBe("1");
    store.removeItem("a");
    expect(store.getItem("a")).toBeNull();
  });
});

describe("browserStore", () => {
  it("falls back to memory when localStorage is missing", () => {
    const store = browserStore();
    store.setItem("b", "2");
    expect(store.getItem("b")).toBe("2");
  });
});
