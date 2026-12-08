import { readFileSync } from "node:fs";
import { afterAll } from "vitest";
import { getPlatformProxy } from "wrangler";
import { D1TaskRepository } from "../src/d1-repository";
import type { Env } from "../src/env";
import { describeTaskRepository } from "./repository-contract";

// Real local D1 (Miniflare), not persisted between runs
const proxies: Awaited<ReturnType<typeof getPlatformProxy<Env>>>[] = [];
const migration = readFileSync(
  new URL("../migrations/0001_create_tasks.sql", import.meta.url),
  "utf8",
);

describeTaskRepository("D1", async () => {
  const proxy = await getPlatformProxy<Env>({ environment: "dev", persist: false });
  proxies.push(proxy);
  const db = proxy.env.DB;
  await db.exec("DROP TABLE IF EXISTS tasks");
  for (const statement of migration.split(";")) {
    const sql = statement.replace(/--.*$/gm, "").replace(/\s+/g, " ").trim();
    if (sql) await db.exec(sql);
  }
  return new D1TaskRepository(db);
});

afterAll(async () => {
  await Promise.all(proxies.map((proxy) => proxy.dispose()));
});
