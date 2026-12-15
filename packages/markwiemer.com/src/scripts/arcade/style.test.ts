/** @file Tests for choosing, saving, and loading the arcade style. */
import { beforeEach, expect, it } from "vitest";

import { ARCADE_STYLES, DEFAULT_STYLE, STYLE_KEY, loadStyle, parseStyle, saveStyle } from "./style";
import { memoryStore, type KeyValueStore } from "./store";

let store: KeyValueStore;
beforeEach(() => {
  store = memoryStore();
});

it("offers Default and Bubble Gum", () => {
  expect(ARCADE_STYLES).toEqual(["default", "bubble-gum"]);
});

it("uses Default when nothing is saved", () => {
  expect(loadStyle(store)).toBe(DEFAULT_STYLE);
});

it("round-trips a saved style", () => {
  saveStyle("bubble-gum", store);
  expect(loadStyle(store)).toBe("bubble-gum");
});

it("saves the style as plain text so the page can apply it before paint", () => {
  saveStyle("bubble-gum", store);
  expect(store.getItem(STYLE_KEY)).toBe("bubble-gum");
});

it("falls back to Default for an unknown style", () => {
  expect(parseStyle("neon")).toBe(DEFAULT_STYLE);
});

it("falls back to Default when storage throws", () => {
  const broken: KeyValueStore = {
    ...store,
    getItem: () => {
      throw new Error("blocked");
    },
  };
  expect(loadStyle(broken)).toBe(DEFAULT_STYLE);
});
