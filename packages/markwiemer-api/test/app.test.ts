import { beforeEach, describe, expect, test } from "vitest";
import { createTokenVerifier } from "../src/auth";
import type { Env } from "../src/env";
import { createApp } from "../src/index";
import { MemoryTaskRepository } from "../src/repository";
import { limits } from "../src/sync-request";
import { audience, createTestKeys, issuer } from "./token";

const testKeys = await createTestKeys();
const origin = "https://markwiemer.com";

let repository: MemoryTaskRepository;
let allowRequests: boolean;
let rateLimitKeys: string[];

const env = {
  ALLOWED_ORIGINS: `${origin},http://localhost:4321`,
  RATE_LIMITER: {
    limit: async ({ key }: { key: string }) => {
      rateLimitKeys.push(key);
      return { success: allowRequests };
    },
  },
} as unknown as Env;

const app = createApp({
  repository: () => repository,
  verifier: () => createTokenVerifier({ issuer, audience, keys: testKeys.keys }),
});

async function sync(body: unknown, sub = "alice", headers: Record<string, string> = {}) {
  return app.request(
    "/v1/sync",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await testKeys.sign({ sub })}`,
        "Content-Type": "application/json",
        Origin: origin,
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    },
    env,
  );
}

const change = (id: string, updatedAt = 1) => ({
  id,
  updatedAt,
  deleted: false,
  task: { id, title: id },
});

beforeEach(() => {
  repository = new MemoryTaskRepository();
  allowRequests = true;
  rateLimitKeys = [];
});

describe("POST /v1/sync", () => {
  test("stores changes and returns them with a cursor", async () => {
    const res = await sync({ cursor: 0, changes: [change("a")] });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { changes: unknown[]; cursor: number };
    expect(body.changes).toEqual([change("a")]);
    expect(body.cursor).toBeGreaterThan(0);
  });

  test("returns other devices' changes after the cursor", async () => {
    const first = (await (await sync({ cursor: 0, changes: [change("a")] })).json()) as {
      cursor: number;
    };
    await sync({ cursor: 0, changes: [change("b")] });
    const res = await sync({ cursor: first.cursor, changes: [] });
    expect(((await res.json()) as { changes: unknown[] }).changes).toEqual([change("b")]);
  });

  test("keeps users apart", async () => {
    await sync({ cursor: 0, changes: [change("a")] }, "alice");
    const res = await sync({ cursor: 0, changes: [] }, "bob");
    expect(((await res.json()) as { changes: unknown[] }).changes).toEqual([]);
  });

  test("rejects requests without a valid token", async () => {
    const res = await sync({ cursor: 0, changes: [] }, "alice", { Authorization: "Bearer nope" });
    expect(res.status).toBe(401);
    expect(res.headers.get("WWW-Authenticate")).toBe("Bearer");
  });

  test("rejects invalid bodies", async () => {
    expect((await sync("{")).status).toBe(400);
    expect((await sync({ cursor: -1, changes: [] })).status).toBe(400);
  });

  test("rejects oversized bodies", async () => {
    const res = await sync(" ".repeat(limits.maxBodyBytes + 1));
    expect(res.status).toBe(413);
  });

  test("rejects users over the task limit", async () => {
    const many = Array.from({ length: limits.maxTasksPerUser }, (_, i) => change(`t${i}`));
    await repository.applyChanges({ iss: issuer, sub: "alice" }, many);
    const res = await sync({ cursor: 0, changes: [change("one-more")] });
    expect(res.status).toBe(422);
  });

  test("rate limits per user", async () => {
    allowRequests = false;
    const res = await sync({ cursor: 0, changes: [] });
    expect(res.status).toBe(429);
    expect(rateLimitKeys).toEqual([`${issuer}|alice`]);
  });
});

describe("CORS", () => {
  test("allows listed origins", async () => {
    const res = await app.request(
      "/v1/sync",
      {
        method: "OPTIONS",
        headers: {
          Origin: "http://localhost:4321",
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "authorization,content-type",
        },
      },
      env,
    );
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:4321");
  });

  test("doesn't allow other origins", async () => {
    const res = await sync({ cursor: 0, changes: [] }, "alice", { Origin: "https://evil.example" });
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});

describe("GET /v1/export", () => {
  async function exportData(sub = "alice") {
    return app.request(
      "/v1/export",
      {
        headers: { Authorization: `Bearer ${await testKeys.sign({ sub })}`, Origin: origin },
      },
      env,
    );
  }

  test("returns the user's account and live tasks", async () => {
    await sync({ cursor: 0, changes: [change("a"), change("b")] });
    await sync({ cursor: 0, changes: [{ id: "b", updatedAt: 2, deleted: true, task: null }] });
    await sync({ cursor: 0, changes: [change("bob's")] }, "bob");

    const res = await exportData();
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toEqual({
      format: "markwiemer.account",
      version: 1,
      exportedAt: expect.any(String),
      account: { issuer, subject: "alice" },
      todo: { tasks: [{ id: "a", title: "a" }] },
    });
  });

  test("rejects requests without a valid token", async () => {
    const res = await app.request("/v1/export", { headers: { Origin: origin } }, env);
    expect(res.status).toBe(401);
  });
});
