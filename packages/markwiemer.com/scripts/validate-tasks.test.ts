/** @file Tests that the validation task list only names scripts that exist. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { tasks } from "./validate-tasks.ts";

const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const scriptNames = Object.keys(packageJson.scripts);

describe("validation tasks", () => {
  it.each(tasks.map(({ name }) => name))("%s is a package script", (name) => {
    expect(scriptNames).toContain(name);
  });
});
