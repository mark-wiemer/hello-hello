/** @file End-to-end tests for Packing Paradise in Katherine's Arcade. */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { copy } from "../scripts/arcade/copy";
import { newGameState, type GameState } from "../scripts/arcade/packing-paradise/game";
import { poolSpaces } from "../scripts/arcade/packing-paradise/rules";
import { PACKING_PARADISE_KEY } from "../scripts/arcade/packing-paradise/storage";
import { PATHS } from "../scripts/paths";

const text = copy.packingParadise;
const SLAB = "slate slab";
const LEDGE = "quartz ledge";
const PEBBLE = "sandstone pebble";

/** Opens a saved game with a known hand */
async function openGame(page: Page, changes: Partial<GameState> = {}) {
  const state: GameState = {
    ...newGameState(1),
    hand: [
      { mineral: "slate", shape: "slab", turns: 0 },
      { mineral: "quartz", shape: "ledge", turns: 0 },
      { mineral: "sandstone", shape: "pebble", turns: 0 },
    ],
    ...changes,
  };
  await page.goto(PATHS.packingParadise);
  await page.evaluate(([key, saved]) => localStorage.setItem(key, saved), [
    PACKING_PARADISE_KEY,
    JSON.stringify(state),
  ] as const);
  await page.reload();
  await expect(page.locator("#packing-paradise-board")).toBeVisible();
}

const handRock = (page: Page, name: string, spaces: number) =>
  page.getByRole("group", { name: text.hand }).getByRole("button", {
    exact: true,
    name: text.handRock(name, spaces),
  });
/** A space, by row and column from 1 */
const space = (page: Page, row: number, column: number, rock: string | null = null) =>
  page.getByRole("button", { exact: true, name: text.space(row, column, rock) });
const status = (page: Page) => page.locator("#packing-paradise-status");

test("drag a rock into the pool", async ({ page }) => {
  await openGame(page);
  const from = (await handRock(page, SLAB, 2).boundingBox())!;
  const left = (await space(page, 3, 2).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(left.x + left.width, left.y + left.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(space(page, 3, 2, SLAB)).toBeVisible();
  await expect(space(page, 3, 3, SLAB)).toBeVisible();
  await expect(page.locator(".packing-paradise-dragged")).toHaveCount(0);
});

test("fill a row by tapping, then undo", async ({ page }) => {
  await openGame(page);
  await handRock(page, LEDGE, 3).click();
  await space(page, 1, 3).click();
  await expect(status(page)).toContainText("The tide carried away 1 rock");
  await expect(space(page, 1, 3)).toBeVisible();
  await expect(page.getByRole("heading", { name: text.level(1, 1, 10) })).toBeVisible();
  await page.getByRole("button", { name: copy.activity.undo }).click();
  await expect(page.getByRole("heading", { name: text.level(1, 0, 10) })).toBeVisible();
  await expect(handRock(page, LEDGE, 3)).toBeVisible();
});

test("tap a selected rock to turn it", async ({ page }) => {
  await openGame(page);
  await handRock(page, LEDGE, 3).click();
  await handRock(page, LEDGE, 3).click();
  await space(page, 3, 4).click();
  for (const row of [2, 3, 4]) await expect(space(page, row, 4, LEDGE)).toBeVisible();
});

test("play with a keyboard", async ({ page }) => {
  await openGame(page);
  await space(page, 1, 2).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(space(page, 2, 3)).toBeFocused();
  await page.keyboard.press("r");
  await page.keyboard.press("Enter");
  await expect(status(page)).toContainText(`Packed ${SLAB}`);
  await expect(space(page, 2, 3, SLAB)).toBeFocused();
});

test("toss a rock and keep the game after a reload", async ({ page }) => {
  await openGame(page);
  await page.getByRole("button", { name: text.toss(3) }).click();
  await expect(status(page)).toContainText(text.log.tossed(SLAB));
  await page.reload();
  await expect(page.getByRole("button", { name: text.toss(2) })).toBeVisible();
  await expect(handRock(page, PEBBLE, 1)).toBeVisible();
});

test("says when the game is over, then starts a new one", async ({ page }) => {
  const boulder = { mineral: "slate", shape: "boulder", turns: 0 } as const;
  await openGame(page, {
    hand: [boulder, boulder, boulder],
    rocks: poolSpaces(0)
      .filter(({ column, row }) => column !== row && !(row === 4 && column === 5))
      .map((spot) => ({ ...spot, mineral: "quartz", shape: "pebble", turns: 0 })),
    score: 42,
    tosses: 0,
  });
  await expect(page.getByText(text.over(42))).toBeVisible();
  await page.getByRole("button", { name: text.newGame }).click();
  await expect(page.getByText(text.score(0))).toBeVisible();
  await expect(page.getByText(text.over(42))).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`has no a11y violations while playing in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await openGame(page);
    await space(page, 3, 3).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("fits a narrow phone", async ({ page }) => {
  await page.setViewportSize({ height: 640, width: 320 });
  // The widest pool
  await openGame(page, { pool: 4 });
  expect((await space(page, 2, 1).boundingBox())!.width).toBeGreaterThanOrEqual(30);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
