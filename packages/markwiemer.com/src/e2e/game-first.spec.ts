/** @file Checks that every game comes first on its page, with everything else below it. */
import { expect, test } from "@playwright/test";

import { copy } from "../scripts/arcade/copy";
import { PATHS } from "../scripts/paths";

/** Farthest a game can start from the top, enough for the menu button but not for a title */
const MAX_TOP_PX = 64;

const viewports = [
  { height: 640, width: 320 },
  { height: 844, width: 390 },
  { height: 375, width: 667 },
  { height: 360, width: 740 },
  { height: 900, width: 700 },
  { height: 800, width: 1280 },
];

/** Each game's first and last parts, and what belongs below them */
const games = [
  {
    below: ["#army-capture-status", "[data-activity-panel]", "#army-capture-new"],
    game: "#army-capture-board",
    lastPart: "#army-capture-board",
    path: PATHS.armyCapture,
    start: copy.armyCapture.againstRobot,
    text: copy.armyCapture,
  },
  {
    below: ["#blocked-up-level", "#blocked-up-moves", "#blocked-up-restart"],
    game: ".blocked-up-tray",
    lastPart: ".blocked-up-tray",
    path: PATHS.blockedUp,
    start: copy.blockedUp.difficulties.beginner,
    text: copy.blockedUp,
  },
  {
    below: ["#packing-paradise-status", "#packing-paradise-level", "#packing-paradise-new"],
    game: ".packing-paradise-pool",
    lastPart: ".packing-paradise-controls",
    path: PATHS.packingParadise,
    // Starts right away, without a chooser
    start: null,
    text: copy.packingParadise,
  },
  {
    below: ["#sudoku-won", "[data-activity-panel]", "#sudoku-new"],
    game: "#sudoku-board",
    lastPart: ".sudoku-controls",
    path: PATHS.sudoku,
    start: copy.sudoku.difficulties.easy,
    text: copy.sudoku,
  },
  {
    below: ["#five-dice-status", "[data-activity-panel]", "#five-dice-new"],
    game: ".five-dice-tray",
    lastPart: ".five-dice-cards",
    path: PATHS.fiveDice,
    start: copy.fiveDice.players(1),
    text: copy.fiveDice,
  },
];

for (const { below, game, lastPart, path, start, text } of games) {
  test(`${text.title} comes first on its page`, async ({ page }) => {
    await page.setViewportSize({ height: 844, width: 390 });
    await page.goto(path);
    if (start) await page.getByRole("button", { name: new RegExp(`^${start}`) }).click();
    await expect(page.locator(game)).toBeVisible();
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    expect((await box(game)).y).toBeLessThanOrEqual(MAX_TOP_PX);
    const last = await box(lastPart);
    const bottom = last.y + last.height;
    for (const selector of ["h1", ...below]) {
      expect((await box(selector)).y, selector).toBeGreaterThanOrEqual(bottom);
    }
    const description = await page.getByText(text.description, { exact: true }).boundingBox();
    expect(description!.y).toBeGreaterThanOrEqual(bottom);
  });

  test(`${text.title} stays clear of the menu button`, async ({ page }) => {
    await page.goto(path);
    if (start) await page.getByRole("button", { name: new RegExp(`^${start}`) }).click();
    await expect(page.locator(game)).toBeVisible();
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      const menu = (await page.locator("#toggleMenu").boundingBox())!;
      const board = (await page.locator(game).boundingBox())!;
      const clear = board.y >= menu.y + menu.height || board.x >= menu.x + menu.width;
      expect(clear, `${viewport.width}px wide`).toBe(true);
    }
  });
}
