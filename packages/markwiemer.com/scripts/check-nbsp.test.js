/** @file Tests for the check that rejects literal non-breaking spaces. */
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Runs the check on one file with the given content, and returns its exit code */
function check(content) {
  const file = join(mkdtempSync(join(tmpdir(), "nbsp-")), "page.astro");
  writeFileSync(file, content);
  return spawnSync("bash", ["scripts/check-nbsp.sh", file]).status;
}

describe("check-nbsp.sh", () => {
  it("passes a non-breaking space written as a code", () => {
    expect(check('text={"Website\\u00a0source"}')).toBe(0);
  });

  it("fails a literal non-breaking space", () => {
    expect(check('text="Website source"')).toBe(1);
  });
});
