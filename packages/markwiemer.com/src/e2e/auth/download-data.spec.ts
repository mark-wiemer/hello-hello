import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { logIn, openMenu } from "./helpers";

test("downloads the user's data as JSON", async ({ page }) => {
  // The local API database persists between runs, so use a unique title
  const title = `Exported task ${Date.now()}`;
  await page.goto("/todo");
  await logIn(page);
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByLabel("Title", { exact: true }).fill(title);
  const synced = page.waitForResponse(
    (res) => res.url().endsWith("/v1/sync") && res.request().postData()?.includes(title) === true,
  );
  await page.getByRole("button", { name: "Save task" }).click();
  // Leaving the tab syncs right away
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await synced;

  await openMenu(page);
  const downloading = page.waitForEvent("download");
  await page
    .getByRole("region", { name: "Profile" })
    .getByRole("button", { name: "Download my data" })
    .click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^markwiemer-data-\d{4}-\d{2}-\d{2}\.json$/);

  const data = JSON.parse(await readFile(await download.path(), "utf8")) as {
    format: string;
    todo: { tasks: { title: string }[] };
  };
  expect(data.format).toBe("markwiemer.account");
  expect(data.todo.tasks.map((task) => task.title)).toContain(title);
});
