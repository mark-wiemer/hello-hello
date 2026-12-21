/** @file Layout test: notes keep fixed positions in `src/public/arcade-katherine/sudoku.css`. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sudokuCss = readFileSync(
  new URL("../../../public/arcade-katherine/sudoku.css", import.meta.url),
  "utf8",
);

describe("sudoku notes layout", () => {
  it("sizes note rows equally so empty notes don't shift the others", () => {
    // Matches the `.sudoku-notes { ... }` rule body: `{`, then any non-`}` characters, then `}`
    const rule = /\.sudoku-notes\s*\{([^}]*)\}/.exec(sudokuCss)?.[1] ?? "";
    expect(rule).toMatch(/grid-template-rows:\s*repeat\(3,\s*1fr\)/);
  });
});
