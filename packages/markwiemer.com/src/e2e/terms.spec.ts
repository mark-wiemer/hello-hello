import { test, expect } from "@playwright/test";

test("publishes the terms and privacy page", async ({ page }) => {
  await page.goto("/terms");
  await expect(page.getByRole("heading", { level: 1, name: "Terms and privacy" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Terms", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Privacy", exact: true })).toBeVisible();
});

test("links to the terms and privacy page from the site menu", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle site navigation" }).click();
  await page.getByRole("link", { name: "Terms and privacy" }).click();
  await expect(page).toHaveURL(/\/terms\/?$/);
});
