import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import { PATHS } from "../scripts/paths";

const pages: { name: string; path: string; disableRules?: string[] }[] = [
  { name: "Home page", path: PATHS.home },
  { name: "Katherine's Arcade", path: PATHS.arcade },
  { name: "Sudoku", path: PATHS.sudoku },
  { name: "Five Dice", path: PATHS.fiveDice },
  { name: "Blocked Up", path: PATHS.blockedUp },
  { name: "Army Capture", path: PATHS.armyCapture },
  {
    name: "Snake game",
    path: `${PATHS.games}snake/`,
    // Standalone game page without standard page landmarks or headings
    disableRules: ["landmark-one-main", "page-has-heading-one", "region"],
  },
  { name: "About page", path: PATHS.about },
  { name: "Glossary", path: PATHS.glossary },
  { name: "Miscellaneous", path: PATHS.misc },
  { name: "Résumé", path: PATHS.resume },
  { name: "Software", path: PATHS.software },
  { name: "Todo", path: PATHS.todo },
];

for (const { name, path, disableRules } of pages) {
  test(`${name} (${path}) has no a11y violations`, async ({ page }) => {
    await page.goto(path);
    const builder = new AxeBuilder({ page });
    if (disableRules) builder.disableRules(disableRules);
    const results = await builder.analyze();
    expect(results.violations).toEqual([]);
  });
}
