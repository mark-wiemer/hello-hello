/** @file Runs tasks in parallel, holding each one back only until the tasks it needs pass. */

/** A named step, and the names of the steps that must pass before it starts */
export interface Task {
  name: string;
  needs?: string[];
}

/** How a task ended. A task is skipped when something it needs did not pass. */
export interface TaskResult {
  name: string;
  status: "passed" | "failed" | "skipped";
  /** How long the task ran, for debugging slow runs */
  ms: number;
}

/** Throws if a need names no task, or if tasks need each other, which would never finish */
function assertRunnable(tasks: Task[]) {
  const byName = new Map(tasks.map((task) => [task.name, task]));
  /** Follows the needs of one task, where `path` is the tasks that led here */
  const visit = (name: string, path: string[]) => {
    const task = byName.get(name);
    if (!task) throw new Error(`No task is named ${name}`);
    if (path.includes(name)) throw new Error(`Tasks form a cycle: ${[...path, name].join(" → ")}`);
    for (const need of task.needs ?? []) visit(need, [...path, name]);
  };
  for (const task of tasks) visit(task.name, []);
}

/**
 * Runs every task that can run, even after others fail, so one run reports as much as possible.
 * `run` resolves to whether the task passed.
 */
export async function runTasks(tasks: Task[], run: (name: string) => Promise<boolean>) {
  assertRunnable(tasks);
  const results = new Map<string, Promise<TaskResult>>();

  /** Starts a task once, after its needs pass, and returns the same result to every caller */
  const start = (task: Task): Promise<TaskResult> => {
    const existing = results.get(task.name);
    if (existing) return existing;

    /** Runs the task itself and times it, counting a thrown error as a failure */
    const execute = async (): Promise<TaskResult> => {
      const startedAt = Date.now();
      const passed = await run(task.name).catch((error: unknown) => {
        console.error(`Something went wrong: ${task.name} did not run.`, error);
        return false;
      });
      const status = passed ? "passed" : "failed";
      return { name: task.name, status, ms: Date.now() - startedAt };
    };

    const needed = tasks.filter(({ name }) => task.needs?.includes(name));
    // Tasks with no needs start right away rather than on a later tick
    const result = needed.length
      ? Promise.all(needed.map(start)).then((needs) =>
          needs.every(({ status }) => status === "passed")
            ? execute()
            : { name: task.name, status: "skipped" as const, ms: 0 },
        )
      : execute();
    results.set(task.name, result);
    return result;
  };

  return Promise.all(tasks.map(start));
}

/** One line per task: its status, how long it took, and its name */
export function summarize(results: TaskResult[]) {
  return results
    .map(({ name, status, ms }) => `${status.padEnd(8)} ${(ms / 1000).toFixed(1)}s  ${name}`)
    .join("\n");
}
