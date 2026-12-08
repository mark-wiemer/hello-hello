import { test, expect, type Browser, type Page } from "@playwright/test";
import { logIn } from "./helpers";

const waitForSync = (page: Page) =>
  page.waitForResponse((res) => res.url().endsWith("/v1/sync") && res.ok());

/** Each device is a separate browser context, logged in as the mock IdP's user */
async function openDevice(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.clock.install();
  await page.goto("/");
  await logIn(page);
  // Wait for the sync at page load, so later waits match the sync they expect
  const loaded = waitForSync(page);
  await page.goto("/todo");
  await loaded;
  return page;
}

async function createTask(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByRole("button", { name: "Save task" }).click();
}

test("syncs tasks between devices every 30 seconds", async ({ browser }) => {
  // The local API database persists between runs, so use a unique title
  const title = `Water plants ${Date.now()}`;
  const laptop = await openDevice(browser);
  await createTask(laptop, title);
  const pushed = waitForSync(laptop);
  await laptop.clock.runFor(30_000);
  await pushed;

  const phone = await openDevice(browser);
  await expect(phone.getByRole("cell", { name: title, exact: true })).toBeVisible();

  await phone.getByRole("row", { name: title }).getByRole("button", { name: "Delete" }).click();
  await phone.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  const deleted = waitForSync(phone);
  await phone.clock.runFor(30_000);
  await deleted;

  const pulled = waitForSync(laptop);
  await laptop.clock.runFor(30_000);
  await pulled;
  await expect(laptop.getByRole("cell", { name: title, exact: true })).toHaveCount(0);
});

test("merges this device's tasks into the account at first login", async ({ browser }) => {
  const title = `Device task ${Date.now()}`;
  const page = await (await browser.newContext()).newPage();
  await page.goto("/todo");
  await createTask(page, title);

  await page.goto("/");
  await logIn(page);
  const synced = waitForSync(page);
  await page.goto("/todo");
  await synced;
  await expect(page.getByRole("cell", { name: title, exact: true })).toBeVisible();

  const other = await openDevice(browser);
  await expect(other.getByRole("cell", { name: title, exact: true })).toBeVisible();
});
