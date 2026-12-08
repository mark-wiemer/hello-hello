import { test, expect, type Page } from "@playwright/test";

async function openMenu(page: Page) {
  await page.getByRole("button", { name: "Toggle site navigation" }).click();
}

test("logs in with the IdP, greets the user, and logs out", async ({ page }) => {
  await page.goto("/");
  await openMenu(page);
  const profile = page.getByRole("region", { name: "Profile" });
  await profile.getByRole("button", { name: "Log in" }).click();

  await page.waitForURL("/");
  await openMenu(page);
  await expect(profile.getByText("Hello, Mock User")).toBeVisible();
  await expect(profile.getByText("More profile features coming soon.")).toBeVisible();

  await profile.getByRole("button", { name: "Log out" }).click();
  await page.waitForURL("/");
  await openMenu(page);
  await expect(profile.getByRole("button", { name: "Log in" })).toBeVisible();
  await expect(profile.getByText("Hello,")).toHaveCount(0);
});

test("returns to the page where the user started logging in", async ({ page }) => {
  await page.goto("/glossary");
  await openMenu(page);
  await page
    .getByRole("region", { name: "Profile" })
    .getByRole("button", { name: "Log in" })
    .click();
  await page.waitForURL("/glossary");
});
