/** @file End-to-end tests for browser tab titles and old blog addresses. */
import { expect, test } from "@playwright/test";

import { copy } from "../scripts/arcade/copy";
import { GAMES } from "../scripts/arcade/games";
import { blogPostPath, PATHS } from "../scripts/paths";

const pages = [
  { href: PATHS.home, name: "Home" },
  { href: PATHS.arcade, name: copy.app.title },
  ...GAMES.map(({ href, title }) => ({ href, name: title })),
];

for (const { href, name } of pages) {
  test(`${name} has its name and the site's in the tab title`, async ({ page }) => {
    await page.goto(href);
    await expect(page).toHaveTitle(`${name} - markwiemer.com`);
  });
}

test("the résumé is spelled with accents, at a plain address", async ({ page }) => {
  await page.goto(PATHS.home);
  await expect(page.locator(`#siteMenu a[href="${PATHS.resume}"]`)).toHaveText("Résumé");
  await page.getByRole("link", { exact: true, name: "my résumé" }).click();
  await expect(page).toHaveURL("/resume/");
  await expect(page).toHaveTitle("Mark Wiemer's résumé - markwiemer.com");
});

test("old addresses of blog post files open the post", async ({ page }) => {
  await page.goto(`${PATHS.blog}content/2023-04-17-who-am-i/`);
  await expect(page).toHaveURL(blogPostPath("who-am-i"));
});

test("unknown pages say so in the tab", async ({ page }) => {
  await page.goto("/no-such-page/");
  await expect(page).toHaveTitle("Page not found - markwiemer.com");
});
