/** @file Small DOM helpers shared by arcade page scripts. */

/** Returns the element for `selector`, or throws with a message naming the missing control. */
export function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Arcade page is missing ${selector}`);
  return element;
}
