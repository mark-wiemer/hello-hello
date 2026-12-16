/** @file Tests for reading, writing, and linking workout timer settings. */
import { describe, expect, it } from "vitest";

import {
  loadSavedQuery,
  parseSettings,
  saveQuery,
  STORAGE_KEY,
  toQuery,
  withoutSettings,
  withSettings,
} from "./settings";

/** A complete, valid set of settings */
const session = { prepSeconds: 0, reps: 4, setupSeconds: 8, speech: false, workSeconds: 75 };

/** The query string for `session` */
const query = "reps=4&work=75&prep=0&setup=8&speech=0";

/** Stands in for a browser that blocks storage */
function blocked(): never {
  throw new Error("blocked");
}

describe("toQuery", () => {
  it("writes every setting", () => {
    expect(toQuery(session)).toBe(query);
  });
});

describe("parseSettings", () => {
  it("reads every setting", () => {
    expect(parseSettings(new URLSearchParams(query)).settings).toEqual(session);
  });

  it("accepts valid settings", () => {
    expect(parseSettings(new URLSearchParams(query)).invalid).toBe(false);
  });

  it("leaves out missing settings", () => {
    expect(parseSettings(new URLSearchParams("reps=2")).settings).toEqual({ reps: 2 });
  });

  const rejected = ["reps=0", "reps=101", "reps=x", "work=0", "prep=3600", "speech=2"];
  for (const text of rejected) {
    it(`leaves out ${text}`, () => {
      expect(parseSettings(new URLSearchParams(text)).settings).toEqual({});
    });

    it(`reports ${text} as invalid`, () => {
      expect(parseSettings(new URLSearchParams(text)).invalid).toBe(true);
    });
  }
});

describe("withSettings", () => {
  it("builds a link and keeps other parameters and the hash", () => {
    const url = withSettings(new URL("https://example.com/misc/?a=1#b"), session);
    expect(url.href).toBe(`https://example.com/misc/?a=1&${query}#b`);
  });
});

describe("withoutSettings", () => {
  it("drops only the settings", () => {
    const url = withoutSettings(new URL(`https://example.com/misc/?a=1&${query}#b`));
    expect(url.href).toBe("https://example.com/misc/?a=1#b");
  });
});

describe("loadSavedQuery", () => {
  it("reads the saved query", () => {
    const items = new Map([[STORAGE_KEY, query]]);
    expect(loadSavedQuery(() => ({ getItem: (key) => items.get(key) ?? null }))).toBe(query);
  });

  it("is empty when storage is blocked", () => {
    expect(loadSavedQuery(blocked)).toBe("");
  });
});

describe("saveQuery", () => {
  it("writes under the timer's key", () => {
    const items = new Map<string, string>();
    saveQuery(() => ({ setItem: (key, value) => void items.set(key, value) }), session);
    expect(items.get(STORAGE_KEY)).toBe(query);
  });

  it("does not throw when storage is blocked", () => {
    expect(() => saveQuery(blocked, session)).not.toThrow();
  });
});
