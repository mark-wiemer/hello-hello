/** @file End-to-end tests for Blocked Up in Katherine's Arcade. */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { newGameState } from "../scripts/arcade/blocked-up/game";
import { DIFFICULTIES } from "../scripts/arcade/blocked-up/levels";
import { BLOCKED_UP_KEY } from "../scripts/arcade/blocked-up/storage";
import { copy } from "../scripts/arcade/copy";
import { PATHS } from "../scripts/paths";

const text = copy.blockedUp;

/** Opens a saved level where block A must drop 3 before the heart block can reach the exit. */
async function openTwoMoveLevel(page: Page) {
  const state = newGameState("easy", 1, {
    blocks: [
      { axis: "horizontal", lane: 2, length: 2, position: 0 },
      { axis: "vertical", lane: 4, length: 3, position: 0 },
    ],
    fewest: 2,
  });
  await page.goto(PATHS.blockedUp);
  await page.evaluate(([key, saved]) => localStorage.setItem(key, saved), [
    BLOCKED_UP_KEY,
    JSON.stringify(state),
  ] as const);
  await page.reload();
  await expect(heart(page)).toBeVisible();
}

const heart = (page: Page) => page.getByRole("button", { name: /^Heart block/ });
const blockA = (page: Page) => page.getByRole("button", { name: /^Block A/ });

/** Drags a block by a number of squares */
async function drag(page: Page, name: "A" | "heart", columns: number, rows: number) {
  const block = name === "A" ? blockA(page) : heart(page);
  await block.scrollIntoViewIfNeeded();
  const square = (await page.locator("#blocked-up-board").boundingBox())!.width / 6;
  const box = (await block.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + columns * square, y + rows * square, { steps: 5 });
  await page.mouse.up();
}

test("offers every difficulty and starts a level", async ({ page }) => {
  await page.goto(PATHS.blockedUp);
  for (const difficulty of DIFFICULTIES) {
    const name = `${text.difficulties[difficulty]} Level 1`;
    await expect(page.getByRole("button", { exact: true, name })).toBeVisible();
  }
  await page.getByRole("button", { name: /^Tricky/ }).click();
  await expect(page.getByRole("heading", { name: "Tricky, level 1" })).toBeFocused();
  await expect(heart(page)).toBeVisible();
});

test("drag blocks to win, then play the next level", async ({ page }) => {
  await openTwoMoveLevel(page);
  await drag(page, "A", 0, 3);
  await expect(blockA(page)).toHaveAccessibleName("Block A, column 5, rows 4 to 6");
  // Dragging too far stops at the wall
  await drag(page, "heart", 5, 0);
  await expect(page.getByText(text.won(2, 2))).toBeVisible();
  await page.getByRole("button", { name: text.nextLevel }).click();
  await expect(page.getByRole("heading", { name: "Easy, level 2" })).toBeVisible();
  await page.getByRole("button", { name: text.newGame }).click();
  await expect(page.getByRole("button", { exact: true, name: "Easy Level 2" })).toBeVisible();
});

test("a block can't be dragged through another", async ({ page }) => {
  await openTwoMoveLevel(page);
  await drag(page, "heart", 5, 0);
  await expect(heart(page)).toHaveAccessibleName("Heart block, row 3, columns 3 to 4");
});

test("tap a block, then a marked square", async ({ page }) => {
  await openTwoMoveLevel(page);
  await blockA(page).click();
  await page.getByRole("button", { name: "Slide block A down 2" }).click();
  await expect(blockA(page)).toHaveAccessibleName("Block A, column 5, rows 3 to 5");
  await expect(blockA(page)).toBeFocused();
  await expect(page.getByRole("button", { name: /^Slide/ })).toHaveCount(0);
});

test("a drag doesn't select the block, and the next tap does", async ({ page }) => {
  await openTwoMoveLevel(page);
  await drag(page, "A", 0, 1);
  await expect(blockA(page)).toHaveAttribute("aria-pressed", "false");
  await blockA(page).click();
  await expect(blockA(page)).toHaveAttribute("aria-pressed", "true");
});

test("slide with arrow keys, undo, and start over", async ({ page }) => {
  await openTwoMoveLevel(page);
  await blockA(page).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByText(text.moves(1))).toBeVisible();
  await page.keyboard.press("Control+z");
  await expect(blockA(page)).toHaveAccessibleName("Block A, column 5, rows 2 to 4");
  await page.getByRole("button", { name: text.restart }).click();
  await expect(blockA(page)).toHaveAccessibleName("Block A, column 5, rows 1 to 3");
  await expect(page.getByText(text.moves(0))).toBeVisible();
});

test("keeps the level after a reload", async ({ page }) => {
  await openTwoMoveLevel(page);
  await drag(page, "A", 0, 1);
  await page.reload();
  await expect(blockA(page)).toHaveAccessibleName("Block A, column 5, rows 2 to 4");
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`has no a11y violations while playing in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await openTwoMoveLevel(page);
    await blockA(page).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("fits a narrow phone", async ({ page }) => {
  await page.setViewportSize({ height: 640, width: 320 });
  await openTwoMoveLevel(page);
  expect((await heart(page).boundingBox())!.height).toBeGreaterThanOrEqual(40);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
