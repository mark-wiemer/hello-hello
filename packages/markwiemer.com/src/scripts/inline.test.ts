/** @file Tests for turning a TypeScript function into an inline script. */
import { describe, expect, it } from "vitest";

import { inlineScript } from "./inline";

describe("inlineScript", () => {
  it("calls the function with its arguments when run", () => {
    const target: string[] = [];
    const script = inlineScript((first: string, second: string) => {
      (globalThis as unknown as { seen: string[] }).seen.push(first, second);
    }, "a", "b");
    Object.assign(globalThis, { seen: target });
    new Function(script)();
    expect(target).toEqual(["a", "b"]);
  });
});
