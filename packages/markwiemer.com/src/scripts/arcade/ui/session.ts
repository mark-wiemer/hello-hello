/**
 * @file Wires a game reducer to the activity panel: undo, redo, the move list,
 * screen reader announcements and keyboard shortcuts.
 */
import { historyShortcut, listEntries } from "../activity";
import { copy } from "../copy";
import { createHistory, historyReducer, type History, type HistoryOptions } from "../history";

/** A running game with undo and redo. */
export type GameSession<S, A> = {
  /** The current game state */
  readonly state: S;
  dispatch: (action: A) => void;
  undo: () => void;
  redo: () => void;
  /** Start over from `state` with an empty activity log */
  reset: (state: S) => void;
};

/** Options for `createSession`. */
export type SessionOptions<S, A> = {
  reducer: (state: S, action: A) => S;
  log: HistoryOptions<S, A>;
  initial: S;
  /** Called after every change, including undo, redo and reset */
  onChange: (state: S) => void;
  /** Element that contains the `ActivityPanel` markup */
  panel: HTMLElement;
  /** Short name for debug logs, e.g. `sudoku` */
  name: string;
};

function part<T extends Element>(panel: HTMLElement, attribute: string): T {
  const element = panel.querySelector<T>(`[${attribute}]`);
  if (!element) throw new Error(`Activity panel is missing [${attribute}]`);
  return element;
}

/** Creates a game session and renders its activity panel. */
export function createSession<S, A>(options: SessionOptions<S, A>): GameSession<S, A> {
  const { panel, name } = options;
  const reduce = historyReducer(options.reducer, options.log);
  const undoButton = part<HTMLButtonElement>(panel, "data-activity-undo");
  const redoButton = part<HTMLButtonElement>(panel, "data-activity-redo");
  const list = part<HTMLOListElement>(panel, "data-activity-list");
  const empty = part<HTMLParagraphElement>(panel, "data-activity-empty");
  const status = part<HTMLParagraphElement>(panel, "data-activity-status");
  let history: History<S, A> = createHistory(options.initial);

  function render() {
    const rows = listEntries(history);
    list.replaceChildren(
      ...rows.map((row) => {
        const item = document.createElement("li");
        item.textContent = row.undone
          ? copy.activity.undoneEntry(row.description)
          : row.description;
        if (row.undone) item.classList.add("arcade-activity__undone");
        return item;
      }),
    );
    empty.hidden = rows.length > 0;
    undoButton.disabled = history.past.length === 0;
    redoButton.disabled = history.future.length === 0;
  }

  function apply(next: History<S, A>, announcement?: string) {
    if (next === history) return;
    const changed = next.present !== history.present;
    history = next;
    render();
    if (announcement) status.textContent = announcement;
    if (changed) options.onChange(history.present);
  }

  const session: GameSession<S, A> = {
    get state() {
      return history.present;
    },
    dispatch(action) {
      const next = reduce(history, { action, type: "do" });
      console.debug(`[arcade:${name}] action`, action, next === history ? "(no change)" : "");
      apply(next);
    },
    redo() {
      const step = history.future[0];
      if (!step) return;
      console.debug(`[arcade:${name}] redo`, step.entry.description);
      apply(reduce(history, { type: "redo" }), copy.activity.redid(step.entry.description));
    },
    reset(state) {
      console.debug(`[arcade:${name}] reset`);
      history = createHistory(state);
      render();
      options.onChange(state);
    },
    undo() {
      const step = history.past.at(-1);
      if (!step) return;
      console.debug(`[arcade:${name}] undo`, step.entry.description);
      apply(reduce(history, { type: "undo" }), copy.activity.undid(step.entry.description));
    },
  };

  undoButton.addEventListener("click", () => session.undo());
  redoButton.addEventListener("click", () => session.redo());
  document.addEventListener("keydown", (event) => {
    const command = historyShortcut(event);
    if (!command || isTextField(event.target)) return;
    event.preventDefault();
    session[command]();
  });
  render();
  return session;
}

/** True for inputs where keyboard shortcuts belong to the field, like text boxes. */
export function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  return (
    target instanceof HTMLInputElement && !["checkbox", "radio", "button"].includes(target.type)
  );
}
