/** @file End-to-end tests for Katherine's Arcade pages. */
import { expect, test, type Page } from "@playwright/test";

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

/** Starts an easy game, notes a 4 in the first empty cell in box 1, and returns that cell. */
async function noteFourInEmptyCell(page: Page) {
  await page.goto("/sudoku-katherine");
  await page.getByRole("button", { name: "Easy" }).click();
  const empty = page.getByRole("gridcell", { name: /^Empty, box 1/ }).first();
  const position = ((await empty.getAttribute("aria-label")) ?? "").replace("Empty, ", "");
  await empty.click();
  await page.keyboard.press("n");
  await page.keyboard.press("4");
  return page.getByRole("gridcell", { name: `Empty, notes 4, ${position}` });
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

  test("arcade home page switches to the Bubble Gum style", async ({ page }) => {
    await page.goto("/arcade-katherine");
    await page.getByRole("combobox", { name: "Style" }).selectOption("Bubble Gum");
    await expect(page.locator("html")).toHaveAttribute("data-arcade-style", "bubble-gum");
  });

  test("Sudoku keeps the Bubble Gum style after a reload", async ({ page }) => {
    await page.goto("/sudoku-katherine");
    await page.getByRole("button", { name: "Easy" }).click();
    await page.getByRole("combobox", { name: "Style" }).selectOption("Bubble Gum");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-arcade-style", "bubble-gum");
  });

  test("Sudoku shows the saved style in its picker", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("katherines-arcade/style/v1", "bubble-gum"));
    await page.goto("/sudoku-katherine");
    await page.getByRole("button", { name: "Easy" }).click();
    await expect(page.getByRole("combobox", { name: "Style" })).toHaveValue("bubble-gum");
  });

  test("arcade home page uses the Default style when none is saved", async ({ page }) => {
    await page.goto("/arcade-katherine");
    await expect(page.locator("html")).toHaveAttribute("data-arcade-style", "default");
  });

  test("Sudoku plonks a placed digit onto the board", async ({ page }) => {
    const position = await placeFiveInEmptyCell(page);
    const digit = filledCell(page, position).locator(".sudoku-digit");
    await expect(digit).toHaveCSS("animation-name", "sudoku-plonk");
  });

  test("Sudoku skips the plonk when the player prefers reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const position = await placeFiveInEmptyCell(page);
    const digit = filledCell(page, position).locator(".sudoku-digit");
    await expect(digit).toHaveCSS("animation-name", "none");
  });

  test("Sudoku doesn't plonk digits that were already on the board", async ({ page }) => {
    await openAlmostSolvedGame(page);
    const given = page.getByRole("gridcell", { name: /^3, given, box 1, row 1, column 2$/ });
    await expect(given.locator(".sudoku-digit")).toHaveCSS("animation-name", "none");
  });

  test("Sudoku pencils in a new note", async ({ page }) => {
    const cell = await noteFourInEmptyCell(page);
    const note = cell.locator(".sudoku-notes > span").nth(3);
    await expect(note).toHaveCSS("animation-name", "sudoku-pencil");
  });

  test("Sudoku skips the pencil stroke when the player prefers reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const cell = await noteFourInEmptyCell(page);
    const note = cell.locator(".sudoku-notes > span").nth(3);
    await expect(note).toHaveCSS("animation-name", "none");
  });

  test("Sudoku throws confetti when the puzzle is solved", async ({ page }) => {
    await openAlmostSolvedGame(page);
    await page.keyboard.press("5");
    await expect(page.locator(".sudoku-confetti > span").first()).toBeAttached();
  });

  test("Sudoku sends a wave across the board when the puzzle is solved", async ({ page }) => {
    await openAlmostSolvedGame(page);
    await page.keyboard.press("5");
    const corner = page.getByRole("gridcell", { name: /box 9, row 9, column 9$/ });
    await expect(corner).toHaveCSS("animation-name", "sudoku-wave");
  });

  test("Sudoku skips confetti when the player prefers reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAlmostSolvedGame(page);
    await page.keyboard.press("5");
    await expect.soft(page.getByText("You did it!")).toBeVisible();
    await expect(page.locator(".sudoku-confetti > span")).toHaveCount(0);
  });

  test("Sudoku skips the wave when the player prefers reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAlmostSolvedGame(page);
    await page.keyboard.press("5");
    const corner = page.getByRole("gridcell", { name: /box 9, row 9, column 9$/ });
    await expect(corner).toHaveCSS("animation-name", "none");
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
    predicate: (message) => message.text().includes("for offline play"),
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
