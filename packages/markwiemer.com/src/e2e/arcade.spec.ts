/** @file End-to-end tests for Katherine's Arcade pages. */
import { expect, test } from "@playwright/test";

test.describe("Katherine's Arcade", () => {
  test("home page installs as its own app", async ({ page }) => {
    await page.goto("/arcade-katherine");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      "href",
      "/arcade-katherine/manifest.webmanifest",
    );
    const manifest = await (
      await page.request.get("/arcade-katherine/manifest.webmanifest")
    ).json();
    expect(manifest).toMatchObject({ display: "standalone", start_url: "/arcade-katherine" });
  });

  test("games page links to the arcade", async ({ page }) => {
    await page.goto("/games/");
    await expect(page.getByRole("link", { name: "Katherine's Arcade" })).toHaveAttribute(
      "href",
      "/arcade-katherine",
    );
  });

  test("Sudoku places a digit, undoes it and keeps the game after a reload", async ({ page }) => {
    await page.goto("/arcade-katherine");
    await page.getByRole("link", { name: /^Sudoku/ }).click();
    await expect(page).toHaveURL(/\/sudoku-katherine$/);
    await page.getByRole("button", { name: "Easy" }).click();
    const empty = page.getByRole("gridcell", { name: /^Empty, box 1/ }).first();
    const label = (await empty.getAttribute("aria-label")) ?? "";
    const position = label.replace("Empty, ", "");
    await empty.click();
    await page.keyboard.press("5");
    await expect(
      page.getByRole("gridcell", { name: new RegExp(`^5, .*${position}$`) }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("gridcell", { name: `Empty, ${position}` })).toBeVisible();
    await page.getByRole("button", { name: "Redo" }).click();

    await page.reload();
    await expect(
      page.getByRole("gridcell", { name: new RegExp(`^5, .*${position}$`) }),
    ).toBeVisible();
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
    await expect(notes).toHaveAttribute("aria-checked", "true");
    await expect(notes.getByText("Notes on")).toBeVisible();
    await expect(notes.getByText("Notes off")).toBeHidden();
    expect(await measure()).toEqual(before);
  });

  test("Sudoku disables a digit once all nine are placed", async ({ page }) => {
    const solution = [
      ..."534678912672195348198342567859761423426853791713924856961537284287419635345286179",
    ].map(Number);
    // Every cell given except the first, which needs a 5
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
    await expect(page.getByRole("button", { name: "Enter 1" })).toBeDisabled();
    await page.keyboard.press("1");
    await expect(
      page.getByRole("gridcell", { name: /^Empty, box 1, row 1, column 1$/ }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Enter 5" })).toBeEnabled();
  });

  test("Five Dice rolls, keeps a die, scores and undoes", async ({ page }) => {
    await page.goto("/arcade-katherine");
    await page.getByRole("link", { name: /^Five Dice/ }).click();
    await expect(page).toHaveURL(/\/five-dice-katherine$/);
    await expect(page.getByRole("status").first()).toHaveText("Turn 1 of 13");
    await page.getByRole("button", { name: "Roll (3 left)" }).click();
    const firstDie = page.getByRole("button", { name: /^Die 1, \d$/ });
    await firstDie.click();
    await expect(firstDie).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: /^Chance, \d+$/ }).click();
    await expect(page.getByText("Turn 2 of 13")).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByText("Turn 1 of 13")).toBeVisible();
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
  await page.goto("/five-dice-katherine");
  await expect(page.getByRole("button", { name: "Roll (3 left)" })).toBeVisible();
  await context.setOffline(false);
});
