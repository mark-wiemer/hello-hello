/** @file Tests for loading and saving arcade settings. */
import { beforeEach, expect, it } from "vitest";

import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, saveSettings } from "./settings";
import { memoryStore, type KeyValueStore } from "./store";

let store: KeyValueStore;
beforeEach(() => {
  store = memoryStore();
});

it("returns defaults when nothing is saved", () => {
  expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
});

it("round-trips saved settings", () => {
  const settings = { highlightMatches: false, showConflicts: false };
  saveSettings(settings, store);
  expect(loadSettings(store)).toEqual(settings);
});

it("fills in missing or invalid fields with defaults", () => {
  store.setItem(SETTINGS_KEY, JSON.stringify({ highlightMatches: "yes", showConflicts: false }));
  expect(loadSettings(store)).toEqual({ ...DEFAULT_SETTINGS, showConflicts: false });
});

it("returns defaults for corrupt data", () => {
  store.setItem(SETTINGS_KEY, "{nope");
  expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
});
