import { describe, expect, test } from "vitest";
import { createApp } from "../src/index";

describe("GET /health", () => {
  test("responds ok", async () => {
    const res = await createApp().request("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});
