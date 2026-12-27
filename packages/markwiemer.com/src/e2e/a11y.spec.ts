import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pages: { name: string; path: string; disableRules?: string[] }[] = [
  { name: "Home page", path: "/" },
  { name: "Katherine's Arcade", path: "/arcade-katherine" },
  { name: "Sudoku", path: "/sudoku-katherine" },
  { name: "Five Dice", path: "/five-dice-katherine" },
  { name: "Army Capture", path: "/army-capture-katherine" },
  {
    name: "Snake game",
    path: "/games/snake/",
    // Standalone game page without standard page landmarks or headings
    disableRules: ["landmark-one-main", "page-has-heading-one", "region"],
  },
  { name: "About page", path: "/blog/who-am-i/" },
  { name: "Glossary", path: "/glossary/" },
  { name: "Miscellaneous", path: "/misc/" },
  { name: "Resume", path: "/resume/" },
  { name: "Software", path: "/software/" },
  { name: "Todo", path: "/todo/" },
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
