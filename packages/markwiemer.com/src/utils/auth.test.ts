import { describe, expect, test } from "vitest";
import { getDisplayName, oidcScope } from "./auth";

describe("getDisplayName", () => {
  test.each([
    [{ name: "Ada Lovelace", preferred_username: "ada" }, "Ada Lovelace"],
    [{ given_name: "Ada", preferred_username: "ada" }, "Ada"],
    [{ preferred_username: "ada" }, "ada"],
    [{ email: "ada@example.com" }, "ada@example.com"],
    [{ name: "  ", preferred_username: "ada" }, "ada"],
    [{}, "friend"],
  ])("%o -> %s", (profile, expected) => {
    expect(getDisplayName(profile)).toBe(expected);
  });
});

describe("oidcScope", () => {
  test("asks for a refresh token", () => {
    expect(oidcScope.split(" ")).toEqual(["openid", "profile", "email", "offline_access"]);
  });
});
