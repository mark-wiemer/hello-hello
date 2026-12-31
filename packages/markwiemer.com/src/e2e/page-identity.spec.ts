/** @file End-to-end tests for browser tab titles, icons, and old blog addresses. */
import { expect, test } from "@playwright/test";

import { ARCADE_EMOJI, GAMES } from "../scripts/arcade/games";
import { copy } from "../scripts/arcade/copy";
import { emojiIcon } from "../scripts/page-identity";
import { blogPostPath, PATHS } from "../scripts/paths";

const ICON = 'link[rel="icon"]';

for (const { emoji, href, title } of GAMES) {
  test(`${title} has its own tab title and icon`, async ({ page }) => {
    await page.goto(href);
    await expect(page).toHaveTitle(`${title} - ${copy.app.title}`);
    await expect(page.locator(ICON)).toHaveAttribute("href", emojiIcon(emoji));
  });
}

test("the arcade home page has the arcade's icon", async ({ page }) => {
  await page.goto(PATHS.arcade);
  await expect(page).toHaveTitle(`${copy.app.title} - markwiemer.com`);
  await expect(page.locator(ICON)).toHaveAttribute("href", emojiIcon(ARCADE_EMOJI));
});

test("the home page title is just the site name", async ({ page }) => {
  await page.goto(PATHS.home);
  await expect(page).toHaveTitle("markwiemer.com");
});

test("old addresses of blog post files open the post", async ({ page }) => {
  await page.goto(`${PATHS.blog}content/2023-04-17-who-am-i/`);
  await expect(page).toHaveURL(blogPostPath("who-am-i"));
});

test("unknown pages say so in the tab", async ({ page }) => {
  await page.goto("/no-such-page/");
  await expect(page).toHaveTitle("Page not found - markwiemer.com");
});
