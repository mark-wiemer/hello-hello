/** @file End-to-end tests for the "games" page and the canvas games it lists. */
import { expect, test } from "@playwright/test";

import { PATHS } from "../scripts/paths";

const canvasGames = [
  { name: "Racetrack Tycoon", path: `${PATHS.games}racetrack-tycoon/` },
  { name: "Snake", path: `${PATHS.games}snake/` },
];
const pages = [
  { name: "Games", path: PATHS.games },
  { name: "Dodge the Creeps", path: `${PATHS.games}dodge-the-creeps/` },
  ...canvasGames,
];
const viewports = [
  { height: 640, width: 320 },
  { height: 844, width: 390 },
  { height: 375, width: 667 },
  { height: 1024, width: 768 },
  { height: 800, width: 1280 },
];

for (const { name, path } of pages) {
  test(`${name} has the site navigation`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await page.getByRole("button", { name: "Toggle site navigation" }).click();
    await page.getByRole("link", { exact: true, name: "Blog" }).click();
    await expect(page).toHaveURL(PATHS.blog);
  });
}

for (const { name, path } of canvasGames) {
  for (const viewport of viewports) {
    test(`${name} fits a ${viewport.width}px wide screen, clear of the menu`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(path);
      const menu = (await page.locator("#toggleMenu").boundingBox())!;
      const canvas = (await page.locator("canvas").boundingBox())!;
      expect(canvas.y >= menu.y + menu.height || canvas.x >= menu.x + menu.width).toBe(true);
      expect(canvas.x).toBeGreaterThanOrEqual(0);
      expect(canvas.x + canvas.width).toBeLessThanOrEqual(viewport.width);
      expect(canvas.y + canvas.height).toBeLessThanOrEqual(viewport.height);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test("lists games alphabetically", async ({ page }) => {
  await page.goto(PATHS.games);
  const entries = page.getByRole("list", { exact: true, name: "Games" }).getByRole("listitem");
  const titles = await entries.evaluateAll((items) =>
    items.map((item) => item.querySelector("a")?.textContent ?? ""),
  );
  expect(titles.length).toBeGreaterThan(1);
  expect(titles).toEqual(titles.toSorted((a, b) => a.localeCompare(b)));
});
