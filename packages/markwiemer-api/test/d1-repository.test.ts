import { readFileSync } from "node:fs";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { afterAll } from "vitest";
import { D1TaskRepository } from "../src/d1-repository";
import { describeTaskRepository } from "./repository-contract";

// Real local D1 (Miniflare), in memory, a fresh database per repository
// https://developers.cloudflare.com/workers/testing/miniflare/
const instances: Miniflare[] = [];
const migration = readFileSync(
  new URL("../migrations/0001_create_tasks.sql", import.meta.url).pathname,
  "utf8",
);

describeTaskRepository("D1", async () => {
  const mf = new Miniflare(
    convertV4MiniflareOptions({ modules: true, script: "export default {}", d1Databases: ["DB"] }),
  );
  instances.push(mf);
  const db = (await mf.getD1Database("DB")) as unknown as D1Database;
  for (const statement of migration.split(";")) {
    const sql = statement.replace(/--.*$/gm, "").replace(/\s+/g, " ").trim();
    if (sql) await db.exec(sql);
  }
  return new D1TaskRepository(db);
});

afterAll(async () => {
  await Promise.all(instances.map((mf) => mf.dispose()));
});
