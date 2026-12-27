/** @file End-to-end tests for Army Capture in Katherine's Arcade. */
import { expect, test } from "@playwright/test";

import { PATHS } from "../scripts/paths";

test.beforeEach(async ({ page }) => page.goto(PATHS.armyCapture));

test("sets up, moves, and lets the robot reply", async ({ page }) => {
  await page.getByRole("button", { name: "Play the robot" }).click();
  await page.getByRole("button", { name: "Ready" }).click();
  await expect(page.locator("#army-capture-status")).toHaveText("Red's turn");
  // Front row squares next to open ground; skip pieces that can't move
  for (const column of ["A", "B", "E", "F", "I", "J"]) {
    await page.getByRole("gridcell", { name: new RegExp(`, ${column}4$`) }).click();
    const target = page.getByRole("gridcell", { name: /you can move here/ }).first();
    if (await target.count()) {
      await target.click();
      break;
    }
  }
  await expect(page.locator("#army-capture-status")).toHaveText("Red's turn");
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();
});

test("hides the board between 2 players", async ({ page }) => {
  await page.getByRole("button", { name: "2 players" }).click();
  await expect(page.getByRole("grid")).toBeHidden();
  await page.getByRole("button", { name: "Show my pieces" }).click();
  await expect(page.getByRole("gridcell", { name: /Red Flag/ })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: /Blue Flag/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Ready" }).click();
  await expect(page.getByText("Pass the device to Blue")).toBeVisible();
  await expect(page.getByRole("grid")).toBeHidden();
});

test("fits a narrow phone", async ({ page }) => {
  await page.setViewportSize({ height: 640, width: 320 });
  await page.getByRole("button", { name: "Play the robot" }).click();
  const box = await page.locator(".army-capture-square").first().boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(24);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
