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
  await context.setOffline(false);
});
