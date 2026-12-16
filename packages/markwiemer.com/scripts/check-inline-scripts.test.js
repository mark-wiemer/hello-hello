/** @file Tests for the check that keeps code out of `.astro` script tags. */
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Runs the check on one file with the given content, and returns its exit code */
function check(content) {
  const file = join(mkdtempSync(join(tmpdir(), "inline-scripts-")), "page.astro");
  writeFileSync(file, content);
  return spawnSync("bash", ["scripts/check-inline-scripts.sh", file]).status;
}

describe("check-inline-scripts.sh", () => {
  const allowed = [
    '<script src="../scripts/a.ts"></script>',
    '<script\n  src="../scripts/a.ts"\n>\n</script>',
    "<script is:inline set:html={inlineScript(run)} />",
    "<p>No scripts here</p>",
  ];
  for (const content of allowed) {
    it(`passes ${JSON.stringify(content)}`, () => {
      expect(check(content)).toBe(0);
    });
  }

  const rejected = [
    "<script>run();</script>",
    '<script>\n  import "../scripts/a";\n</script>',
    "<script is:inline\n  define:vars={{ id }}\n>\n  run(id);\n</script>",
  ];
  for (const content of rejected) {
    it(`fails ${JSON.stringify(content)}`, () => {
      expect(check(content)).toBe(1);
    });
  }
});
