/** @file Snapshot-based undo and redo history, shared by every arcade game. */

/** One undoable step, with a human-readable description for the log and screen readers. */
export type LogEntry<A> = {
  id: number;
  action: A;
  description: string;
};

/** A log entry plus the game state on the other side of it. */
export type Step<S, A> = {
  state: S;
  entry: LogEntry<A>;
};

/**
 * Snapshot-based undo history. `past` holds the state before each entry, oldest first;
 * `future` holds the state after each undone entry, next redo first.
 */
export type History<S, A> = {
  present: S;
  past: Step<S, A>[];
  future: Step<S, A>[];
  nextId: number;
};

export type HistoryCommand<S, A> =
  | { type: "do"; action: A }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "reset"; state: S };

export type HistoryOptions<S, A> = {
  /** Describe a logged action, e.g. `Placed 4 in row 1, column 3` */
  describe: (action: A, before: S, after: S) => string;
  /** Return false for actions that change state but shouldn't be undoable, like moving a cursor */
  isLogged?: (action: A, before: S) => boolean;
  /** Maximum number of undo steps to keep (default 500) */
  limit?: number;
};

export function createHistory<S, A>(state: S): History<S, A> {
  return { present: state, past: [], future: [], nextId: 1 };
}

/** Wrap a game reducer so every logged action can be undone and redone. */
export function historyReducer<S, A>(
  reducer: (state: S, action: A) => S,
  { describe, isLogged = () => true, limit = 500 }: HistoryOptions<S, A>,
) {
  return (history: History<S, A>, command: HistoryCommand<S, A>): History<S, A> => {
    switch (command.type) {
      case "reset":
        return createHistory(command.state);

      case "undo": {
        const step = history.past.at(-1);
        if (!step) return history;
        return {
          ...history,
          present: step.state,
          past: history.past.slice(0, -1),
          future: [{ state: history.present, entry: step.entry }, ...history.future],
        };
      }

      case "redo": {
        const [step, ...future] = history.future;
        if (!step) return history;
        return {
          ...history,
          present: step.state,
          past: [...history.past, { state: history.present, entry: step.entry }],
          future,
        };
      }

      case "do": {
        const { action } = command;
        const next = reducer(history.present, action);
        if (next === history.present) return history;
        if (!isLogged(action, history.present)) return { ...history, present: next };
        const entry: LogEntry<A> = {
          id: history.nextId,
          action,
          description: describe(action, history.present, next),
        };
        return {
          present: next,
          past: [...history.past, { state: history.present, entry }].slice(-limit),
          future: [],
          nextId: history.nextId + 1,
        };
      }
    }
  };
}
