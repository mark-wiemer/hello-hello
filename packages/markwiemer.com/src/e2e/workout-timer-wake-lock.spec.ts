/** @file Checks that the workout timer keeps the screen awake only while it runs. */
import { expect, test, type Page } from "@playwright/test";

import { PATHS } from "../scripts/paths";

type TestWindow = Window & {
  /** Wake locks the page holds now */
  heldLocks: Set<EventTarget>;
  /** Hides or shows the page like switching apps, which makes the browser drop its locks */
  setVisibility: (state: DocumentVisibilityState) => void;
};

const heldLocks = (page: Page) =>
  page.evaluate(() => (window as unknown as TestWindow).heldLocks.size);
const setVisibility = (page: Page, state: DocumentVisibilityState) =>
  page.evaluate((next) => (window as unknown as TestWindow).setVisibility(next), state);
const press = (page: Page, name: string) => page.getByRole("button", { exact: true, name }).click();

test.describe("with wake locks", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await page.addInitScript(() => {
      const testWindow = window as unknown as TestWindow;
      const held = new Set<EventTarget>();
      testWindow.heldLocks = held;
      let visibility: DocumentVisibilityState = "visible";
      Object.defineProperty(document, "visibilityState", { get: () => visibility });
      const drop = (lock: EventTarget) => {
        if (held.delete(lock)) lock.dispatchEvent(new Event("release"));
      };
      testWindow.setVisibility = (state) => {
        visibility = state;
        if (state === "hidden") [...held].forEach(drop);
        document.dispatchEvent(new Event("visibilitychange"));
      };
      Object.defineProperty(navigator, "wakeLock", {
        value: {
          request: async () => {
            if (visibility === "hidden") throw new DOMException("Hidden", "NotAllowedError");
            const lock = Object.assign(new EventTarget(), { release: async () => drop(lock) });
            held.add(lock);
            return lock;
          },
        },
      });
    });
    await page.goto(PATHS.misc);
  });

  test("holds one while running, and not while paused or reset", async ({ page }) => {
    expect(await heldLocks(page)).toBe(0);
    await press(page, "Start workout");
    await expect.poll(() => heldLocks(page)).toBe(1);
    await press(page, "Pause");
    await expect.poll(() => heldLocks(page)).toBe(0);
    await press(page, "Resume");
    await expect.poll(() => heldLocks(page)).toBe(1);
    await press(page, "Reset");
    await expect.poll(() => heldLocks(page)).toBe(0);
  });

  test("lets go when the workout is done", async ({ page }) => {
    await page.getByLabel("Reps", { exact: true }).fill("1");
    await press(page, "Start workout");
    await expect.poll(() => heldLocks(page)).toBe(1);
    await page.clock.runFor(30_000);
    await expect(page.locator("#workout-phase")).toHaveText("Completed 1");
    await expect.poll(() => heldLocks(page)).toBe(0);
  });

  test("takes it back when you return to the page, only if still running", async ({ page }) => {
    await press(page, "Start workout");
    await expect.poll(() => heldLocks(page)).toBe(1);
    await setVisibility(page, "hidden");
    expect(await heldLocks(page)).toBe(0);
    await setVisibility(page, "visible");
    await expect.poll(() => heldLocks(page)).toBe(1);

    await press(page, "Pause");
    await setVisibility(page, "hidden");
    await setVisibility(page, "visible");
    expect(await heldLocks(page)).toBe(0);
  });
});

test("runs normally in browsers without wake locks", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "wakeLock", { value: undefined });
  });
  await page.goto(PATHS.misc);
  await press(page, "Start workout");
  await expect(page.locator("#workout-phase")).toHaveText("Prepare");
  await press(page, "Pause");
  expect(errors).toEqual([]);
});
