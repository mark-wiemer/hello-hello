import { test, expect } from "@playwright/test";
import { clickProfileButton, logIn, openMenu } from "./helpers";

test("logs in with the IdP, greets the user, and logs out", async ({ page }) => {
  await page.goto("/");
  await logIn(page);
  await openMenu(page);
  const profile = page.getByRole("region", { name: "Profile" });
  await expect(profile.getByText("Hello, Mock User")).toBeVisible();
  await expect(profile.getByText("More profile features coming soon.")).toBeVisible();
  // Close the menu so the helper can reopen it
  await openMenu(page);

  await clickProfileButton(page, "Log out", "/");
  await openMenu(page);
  await expect(profile.getByRole("button", { name: "Log in" })).toBeVisible();
  await expect(profile.getByText("Hello,")).toHaveCount(0);
});

test("returns to the page where the user started logging in", async ({ page }) => {
  await page.goto("/glossary");
  await logIn(page);
  expect(new URL(page.url()).pathname).toBe("/glossary");
});
