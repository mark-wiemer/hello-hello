/** @file The package scripts that `validate:ci` runs, and which of them wait for others. */
import type { Task } from "./run-tasks.ts";

/** Package scripts to run. Add new validations here. */
export const tasks: Task[] = [
  { name: "check:conflict-markers" },
  { name: "check:inline-scripts" },
  // Waits for the build because both write under `.astro/`
  { name: "test:ci", needs: ["build"] },
  { name: "build" },
  // Reads the built pages in `dist`
  { name: "check:internal-links", needs: ["build"] },
  { name: "check:page-identity", needs: ["build"] },
  { name: "e2e:install" },
  { name: "e2e", needs: ["build", "e2e:install"] },
];
