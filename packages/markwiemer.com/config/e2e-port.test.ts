/**
 * Tests for the e2e port helpers,
 * which let parallel sessions run e2e tests without fighting over one port.
 */
import { createServer } from "node:net";
import { describe, expect, it } from "vitest";
import { findFreePort, resolveE2ePort } from "./e2e-port";

describe("resolveE2ePort", () => {
  it("uses E2E_PORT when it's set", async () => {
    const port = await resolveE2ePort({ E2E_PORT: "4321" }, async () => 1234);
    expect(port).toBe(4321);
  });

  it("finds a free port when E2E_PORT isn't set", async () => {
    const port = await resolveE2ePort({}, async () => 1234);
    expect(port).toBe(1234);
  });
});

describe("findFreePort", () => {
  it("returns a port another server can listen on", async () => {
    const port = await findFreePort();
    const server = createServer();
    const listening = new Promise<boolean>((resolve) => {
      server.once("error", () => resolve(false));
      server.listen(port, "127.0.0.1", () => resolve(true));
    });
    const result = await listening;
    server.close();
    expect(result).toBe(true);
  });
});
