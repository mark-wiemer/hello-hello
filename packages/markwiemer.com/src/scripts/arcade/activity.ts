/** @file Pure helpers for showing and driving the activity log on game pages. */
import type { History } from "./history";

/** One row of the visible activity log. */
export type ActivityRow = { id: number; description: string; undone: boolean };

/** Done entries oldest first, then undone entries in redo order, so the log reads top to bottom. */
export function listEntries<S, A>(history: History<S, A>): ActivityRow[] {
  return [
    ...history.past.map(({ entry }) => ({
      description: entry.description,
      id: entry.id,
      undone: false,
    })),
    ...history.future.map(({ entry }) => ({
      description: entry.description,
      id: entry.id,
      undone: true,
    })),
  ];
}

/** The modifier and key fields of a keyboard event. */
export type KeyPress = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">;

/** Undo for Ctrl+Z or Cmd+Z; redo for Ctrl+Y or Shift with either; otherwise null. */
export function historyShortcut(press: KeyPress): "undo" | "redo" | null {
  if (press.altKey || !(press.ctrlKey || press.metaKey)) return null;
  const key = press.key.toLowerCase();
  if (key === "y" && press.ctrlKey) return "redo";
  if (key !== "z") return null;
  return press.shiftKey ? "redo" : "undo";
}
