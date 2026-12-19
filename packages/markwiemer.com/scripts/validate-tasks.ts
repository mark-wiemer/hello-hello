/** @file The package scripts that `validate:ci` runs, and which of them wait for others. */
import type { Task } from "./run-tasks.ts";

/** Package scripts to run. Add new validations here. */
export const tasks: Task[] = [
  { name: "check:conflict-markers" },
  { name: "check:inline-scripts" },
  // Waits for the build because both write under `.astro/`
  { name: "test:ci", needs: ["build"] },
  { name: "build" },
  { name: "e2e:install" },
  { name: "e2e", needs: ["build", "e2e:install"] },
  // Starts the dev server, mock IdP, and local API. Waits for `test:ci` because the dev server also writes under `.astro/`
  { name: "e2e:auth", needs: ["test:ci", "e2e:install"] },
];
