/** @file End-to-end tests for Katherine's Arcade pages. */
import { expect, test, type Page } from "@playwright/test";

import { copy } from "../scripts/arcade/copy";
import { ARCADE_PAGES, OFFLINE_READY } from "../scripts/arcade/offline";
import { startGitHubPagesServer } from "./github-pages-server";

/** The cell at `position`, e.g. "box 1, row 1, column 2", once it holds a 5. */
function filledCell(page: Page, position: string) {
  return page.getByRole("gridcell", { name: new RegExp(`^5, .*${position}$`) });
}

/** Starts an easy game, types 5 into the first empty cell in box 1, and returns its position. */
async function placeFiveInEmptyCell(page: Page): Promise<string> {
  await page.goto("/sudoku-katherine");
  await page.getByRole("button", { name: "Easy" }).click();
  const empty = page.getByRole("gridcell", { name: /^Empty, box 1/ }).first();
  const position = ((await empty.getAttribute("aria-label")) ?? "").replace("Empty, ", "");
  await empty.click();
  await page.keyboard.press("5");
  return position;
}

/** Opens a saved game where every cell is filled except the first, which needs a 5. */
async function openAlmostSolvedGame(page: Page) {
  const solution = [
    ..."534678912672195348198342567859761423426853791713924856961537284287419635345286179",
  ].map(Number);
  const puzzle = [0, ...solution.slice(1)];
  await page.addInitScript(
    (saved) => {
      localStorage.setItem("katherines-arcade/sudoku/v1", saved);
    },
    JSON.stringify({
      board: puzzle,
      difficulty: "easy",
      notes: new Array(81).fill(0),
      notesMode: false,
      puzzle,
      selected: 0,
      solution,
      won: false,
    }),
  );
  await page.goto("/sudoku-katherine");
}

test.describe("Katherine's Arcade", () => {
  test("games page links to the arcade", async ({ page }) => {
    await page.goto("/games/");
    await expect(page.getByRole("link", { name: "Katherine's Arcade" })).toHaveAttribute(
      "href",
      "/arcade-katherine",
    );
  });

  test("arcade home page links to Sudoku", async ({ page }) => {
    await page.goto("/arcade-katherine");
    await page.getByRole("link", { name: /^Sudoku/ }).click();
    await expect(page).toHaveURL(/\/sudoku-katherine$/);
  });

  test("Sudoku places a digit and undoes it", async ({ page }) => {
    const position = await placeFiveInEmptyCell(page);
    await expect.soft(filledCell(page, position)).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("gridcell", { name: `Empty, ${position}` })).toBeVisible();
  });

  test("Sudoku keeps the game after a reload", async ({ page }) => {
    const position = await placeFiveInEmptyCell(page);
    await expect.soft(filledCell(page, position)).toBeVisible();
    await page.reload();
    await expect(filledCell(page, position)).toBeVisible();
  });

  test("Sudoku notes switch keeps its size when toggled", async ({ page }) => {
    await page.goto("/sudoku-katherine");
    await page.getByRole("button", { name: "Easy" }).click();
    const notes = page.getByRole("switch", { name: "Notes" });
    const digit = page.locator('[data-digit="1"]');
    // Compare sizes and horizontal positions; clicking may scroll the page vertically
    const measure = async () => {
      const [switchBox, digitBox] = [await notes.boundingBox(), await digit.boundingBox()];
      return [switchBox?.width, switchBox?.height, switchBox?.x, digitBox?.x];
    };
    const before = await measure();
    await notes.click();
    await expect.soft(notes.getByText("Notes: On")).toBeVisible();
    expect(await measure()).toEqual(before);
  });

  test("Sudoku notes switch shows only its current label", async ({ page }) => {
    await page.goto("/sudoku-katherine");
    await page.getByRole("button", { name: "Easy" }).click();
    const notes = page.getByRole("switch", { name: "Notes" });
    await notes.click();
    await expect.soft(notes).toHaveAttribute("aria-checked", "true");
    await expect.soft(notes.getByText("Notes: On")).toBeVisible();
    await expect.soft(notes.getByText("Notes: Off")).toBeHidden();
  });

  test("Sudoku page defines its terms in a glossary", async ({ page }) => {
    await page.goto("/sudoku-katherine");
    const glossary = page.getByRole("region", { name: "Glossary" });
    await expect(glossary.getByRole("term").filter({ hasText: "board" })).toBeVisible();
  });

  test("Sudoku disables a digit once all nine are placed", async ({ page }) => {
    await openAlmostSolvedGame(page);
    await expect(page.getByRole("button", { name: "Enter 1" })).toBeDisabled();
  });

  test("Sudoku ignores the keyboard for a digit with all nine placed", async ({ page }) => {
    await openAlmostSolvedGame(page);
    await page.keyboard.press("1");
    await expect(
      page.getByRole("gridcell", { name: /^Empty, box 1, row 1, column 1$/ }),
    ).toBeVisible();
  });

  test("Sudoku keeps offering a digit with fewer than nine placed", async ({ page }) => {
    await openAlmostSolvedGame(page);
    await expect(page.getByRole("button", { name: "Enter 5" })).toBeEnabled();
  });
});

test("Katherine's Arcade plays offline after one visit to the home page", async ({
  context,
  page,
}) => {
  const cached = page.waitForEvent("console", {
    predicate: (message) => message.text().includes(OFFLINE_READY),
    timeout: 5000,
  });
  await page.goto("/arcade-katherine");
  await cached;

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Katherine's Arcade");
  await page.goto("/sudoku-katherine");
  await expect(page.getByRole("button", { name: "Easy" })).toBeVisible();
  await context.setOffline(false);
});

/** The arcade home page and Sudoku, without closing slashes, so GitHub Pages redirects them */
const [arcadePath, sudokuPath] = ARCADE_PAGES.map((path) => path.replace(/\/$/, ""));

for (const firstPage of [arcadePath, sudokuPath]) {
  test(`Every arcade URL opens offline on GitHub Pages after one visit to ${firstPage}`, async ({
    page,
  }) => {
    const server = await startGitHubPagesServer();
    try {
      const cached = page.waitForEvent("console", {
        predicate: (message) => message.text().includes(OFFLINE_READY),
        timeout: 5000,
      });
      await page.goto(server.url + firstPage);
      await cached;
    } finally {
      // Stopping the server takes the site offline for the service worker too
      await server.close();
    }

    await page.goto(server.url + sudokuPath);
    await page.getByRole("button", { name: "Easy" }).click();
    await expect(page.getByRole("gridcell").first()).toBeVisible();
    // The game in progress is still there at the other form of the URL
    await page.goto(`${server.url}${sudokuPath}/`);
    await expect(page.getByRole("gridcell").first()).toBeVisible();
    for (const path of [arcadePath, `${arcadePath}/`]) {
      await page.goto(server.url + path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy.app.title);
    }
    // The installed app opens at the manifest's `start_url`
    await page.goto(server.url + "/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}
