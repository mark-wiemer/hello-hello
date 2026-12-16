/** @file Lets a script that must run inline, such as before first paint, live in TypeScript. */

/**
 * The source of a script that calls `script` with `args`, for `<script is:inline set:html>`.
 * The function is copied as text, so it must not use imports or anything else outside itself.
 */
export function inlineScript<Args extends string[]>(script: (...args: Args) => void, ...args: Args) {
  return `(${script})(...${JSON.stringify(args)});`;
}
