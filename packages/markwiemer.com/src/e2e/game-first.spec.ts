/** @file Checks that games sit right below the page title, with everything else below them. */
import { expect, test } from "@playwright/test";

import { copy } from "../scripts/arcade/copy";
import { PATHS } from "../scripts/paths";

/** Most space between the title and the game, too little for a line of text and its margins */
const MAX_GAP_PX = 40;

/** Each game's first and last parts, and what belongs below them */
const games = [
  {
    below: ["#blocked-up-level", "#blocked-up-moves", "#blocked-up-restart"],
    game: ".blocked-up-tray",
    lastPart: ".blocked-up-tray",
    path: PATHS.blockedUp,
    start: copy.blockedUp.difficulties.beginner,
    text: copy.blockedUp,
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
  test(`${text.title} puts the game right below the title`, async ({ page }) => {
    await page.setViewportSize({ height: 844, width: 390 });
    await page.goto(path);
    await page.getByRole("button", { name: new RegExp(`^${start}`) }).click();
    await expect(page.locator(game)).toBeVisible();
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const title = await box("h1");
    expect((await box(game)).y - (title.y + title.height)).toBeLessThanOrEqual(MAX_GAP_PX);
    const last = await box(lastPart);
    const bottom = last.y + last.height;
    for (const selector of below) {
      expect((await box(selector)).y, selector).toBeGreaterThanOrEqual(bottom);
    }
    const description = await page.getByText(text.description, { exact: true }).boundingBox();
    expect(description!.y).toBeGreaterThanOrEqual(bottom);
  });
}
