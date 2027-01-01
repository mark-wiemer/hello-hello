import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import { PATHS } from "../scripts/paths";

const pages: { name: string; path: string }[] = [
  { name: "Home page", path: PATHS.home },
  { name: "Katherine's Arcade", path: PATHS.arcade },
  { name: "Sudoku", path: PATHS.sudoku },
  { name: "Five Dice", path: PATHS.fiveDice },
  { name: "Packing Paradise", path: PATHS.packingParadise },
  { name: "Blocked Up", path: PATHS.blockedUp },
  { name: "Army Capture", path: PATHS.armyCapture },
  { name: "Games", path: PATHS.games },
  { name: "Racetrack Tycoon", path: `${PATHS.games}racetrack-tycoon/` },
  { name: "Snake", path: `${PATHS.games}snake/` },
  { name: "About page", path: PATHS.about },
  { name: "Glossary", path: PATHS.glossary },
  { name: "Miscellaneous", path: PATHS.misc },
  { name: "Résumé", path: PATHS.resume },
  { name: "Software", path: PATHS.software },
  { name: "Todo", path: PATHS.todo },
];

for (const { name, path } of pages) {
  test(`${name} (${path}) has no a11y violations`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
}
