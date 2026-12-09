import { generateKeyPair, SignJWT } from "jose";
import { beforeAll, describe, expect, test } from "vitest";
import { createTokenVerifier, type TokenVerifier } from "../src/auth";
import { audience, createTestKeys, issuer } from "./token";

describe("createTokenVerifier", () => {
  let verify: TokenVerifier;
  let sign: Awaited<ReturnType<typeof createTestKeys>>["sign"];

  beforeAll(async () => {
    const testKeys = await createTestKeys();
    sign = testKeys.sign;
    verify = createTokenVerifier({ issuer, audience, keys: testKeys.keys });
  });

  test("returns the user for a valid token", async () => {
    expect(await verify(`Bearer ${await sign()}`)).toEqual({ iss: issuer, sub: "alice" });
  });

  test.each([
    ["no header", async () => undefined],
    ["wrong scheme", async () => `Basic ${await sign()}`],
    ["garbage", async () => "Bearer not-a-jwt"],
    ["wrong issuer", async () => `Bearer ${await sign({ iss: "https://evil.example" })}`],
    ["wrong audience", async () => `Bearer ${await sign({ aud: "other" })}`],
    ["expired", async () => `Bearer ${await sign({}, "-1m")}`],
    ["no subject", async () => `Bearer ${await sign({ sub: undefined })}`],
  ])("rejects %s", async (_name, header) => {
    expect(await verify(await header())).toBeNull();
  });

  test("rejects a token signed by another key", async () => {
    const { privateKey } = await generateKeyPair("RS256");
    const token = await new SignJWT({ iss: issuer, aud: audience, sub: "alice" })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setExpirationTime("1h")
      .sign(privateKey);
    expect(await verify(`Bearer ${token}`)).toBeNull();
  });
});
