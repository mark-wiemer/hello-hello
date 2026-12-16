/** @file Runs every CI validation in parallel, so one run shows as many errors as possible. */
import { spawn, type ChildProcess } from "node:child_process";
import process from "node:process";

import { runTasks, summarize, type Task } from "./run-tasks.ts";

/** Package scripts to run. Add new validations here. */
const tasks: Task[] = [
  { name: "check:conflict-markers" },
  { name: "check:inline-scripts" },
  // Waits for the build because both write under `.astro/`
  { name: "test:ci", needs: ["build"] },
  { name: "build" },
  { name: "e2e:install" },
  { name: "e2e", needs: ["build", "e2e:install"] },
];

/** Output so far of each task that is still running, by task name */
const runningOutput = new Map<string, Buffer[]>();

/** Task processes that are still running, so an interrupt can stop them */
const runningChildren = new Set<ChildProcess>();

/** Prints what unfinished tasks wrote so far, so a timeout or Ctrl-C still explains a hang, then stops them */
function printUnfinished(signal: NodeJS.Signals) {
  for (const [name, output] of runningOutput) {
    console.log(`\n===== ${name} was still running at ${signal} =====`);
    console.log(Buffer.concat(output).toString("utf8").trimEnd());
  }
  for (const child of runningChildren) child.kill();
  process.exit(1);
}
process.on("SIGINT", printUnfinished);
process.on("SIGTERM", printUnfinished);

/** Runs a package script, then prints its output in one block so parallel tasks don't mix */
function runScript(name: string) {
  console.log(`Started ${name}`);
  return new Promise<boolean>((resolve, reject) => {
    // Run npm's own script with Node when we know it,
    // because Windows can't spawn `npm` or `npm.cmd` without a shell
    const npmScript = process.env.npm_execpath;
    const [command, args] = npmScript
      ? [process.execPath, [npmScript, "run", name]]
      : ["npm", ["run", name]];
    // No input, so a task that asks a question fails instead of waiting unseen
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    const output: Buffer[] = [];
    runningOutput.set(name, output);
    runningChildren.add(child);
    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stderr.on("data", (chunk) => output.push(chunk));
    child.on("error", (error) => {
      runningOutput.delete(name);
      runningChildren.delete(child);
      reject(error);
    });
    child.on("close", (code) => {
      runningOutput.delete(name);
      runningChildren.delete(child);
      const passed = code === 0;
      console.log(`\n===== ${name} ${passed ? "passed" : "failed"} =====`);
      console.log(Buffer.concat(output).toString("utf8").trimEnd());
      resolve(passed);
    });
  });
}

const results = await runTasks(tasks, runScript);
console.log(`\n${summarize(results)}`);
if (results.every(({ status }) => status === "passed")) {
  console.log("All CI validations passed, ready to deploy");
} else {
  process.exitCode = 1;
}
