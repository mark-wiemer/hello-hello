/**
 * @file Arcade settings: load and save with validation.
 * The light and dark theme comes from the site's own theme toggle, not from here.
 */
import { STORE_PREFIX, type KeyValueStore } from "./store";

/** Player preferences that apply across games. */
export type Settings = {
  /** Highlight every cell holding the selected digit */
  highlightMatches: boolean;
  /** Mark digits that repeat in a row, column, or box */
  showConflicts: boolean;
};

/** Settings used when nothing valid is saved. */
export const DEFAULT_SETTINGS: Settings = {
  highlightMatches: true,
  showConflicts: true,
};

/** Storage key for settings; bump the version when the shape changes. */
export const SETTINGS_KEY = `${STORE_PREFIX}settings/v1`;

/** Saves settings as JSON. */
export function saveSettings(settings: Settings, store: KeyValueStore): void {
  store.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/** Loads settings, replacing any missing or invalid field with its default. */
export function loadSettings(store: KeyValueStore): Settings {
  try {
    const raw = store.getItem(SETTINGS_KEY);
    if (raw === null) return DEFAULT_SETTINGS;
    const saved = JSON.parse(raw) as Partial<Record<keyof Settings, unknown>>;
    return {
      highlightMatches:
        typeof saved.highlightMatches === "boolean"
          ? saved.highlightMatches
          : DEFAULT_SETTINGS.highlightMatches,
      showConflicts:
        typeof saved.showConflicts === "boolean"
          ? saved.showConflicts
          : DEFAULT_SETTINGS.showConflicts,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
