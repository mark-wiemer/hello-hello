/**
 * Unit tests for the worker's pure core: origin checks, request parsing,
 * honeypot handling, and email construction.
 */
import { describe, expect, it } from "vitest";
import {
  FEEDBACK_MAX_LENGTH,
  buildFeedbackEmail,
  corsHeaders,
  isAllowedOrigin,
  parseAllowedOrigins,
  parseFeedbackRequest,
} from "./core";

/** Decodes the base64 body of a raw MIME message built by `buildFeedbackEmail`. */
function decodeBody(raw: string): string {
  const body = raw.split("\r\n\r\n")[1].replace(/\r\n/g, "");
  const bytes = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Returns the value of `name` from the raw MIME header block, if present. */
function header(raw: string, name: string): string | undefined {
  const line = raw
    .split("\r\n\r\n")[0]
    .split("\r\n")
    .find((l) => l.toLowerCase().startsWith(`${name.toLowerCase()}:`));
  return line?.slice(name.length + 1).trim();
}

describe("parseAllowedOrigins", () => {
  it("splits on commas and trims", () => {
    expect(parseAllowedOrigins(" https://a.com, http://localhost:4321 ,")).toEqual([
      "https://a.com",
      "http://localhost:4321",
    ]);
  });
});

describe("isAllowedOrigin", () => {
  const allowed = ["https://markwiemer.com", "http://localhost:4321"];

  it("accepts listed origins exactly", () => {
    expect(isAllowedOrigin("https://markwiemer.com", allowed)).toBe(true);
    expect(isAllowedOrigin("http://localhost:4321", allowed)).toBe(true);
  });

  it("rejects missing, unlisted, and look-alike origins", () => {
    expect(isAllowedOrigin(null, allowed)).toBe(false);
    expect(isAllowedOrigin("https://evil.com", allowed)).toBe(false);
    expect(isAllowedOrigin("https://markwiemer.com.evil.com", allowed)).toBe(false);
  });
});

describe("corsHeaders", () => {
  it("echoes an allowed origin", () => {
    expect(corsHeaders("https://markwiemer.com", ["https://markwiemer.com"])).toEqual({
      "access-control-allow-headers": "content-type",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-origin": "https://markwiemer.com",
      "access-control-max-age": "86400",
      vary: "Origin",
    });
  });

  it("omits allow-origin for other origins", () => {
    expect(corsHeaders("https://evil.com", ["https://markwiemer.com"])).toEqual({
      vary: "Origin",
    });
  });
});

describe("parseFeedbackRequest", () => {
  const valid = {
    email: " you@example.com ",
    feedback: " Hello ",
    page: "/blog",
    turnstileToken: "tok",
    website: "",
  };

  it("accepts a valid body and trims text", () => {
    expect(parseFeedbackRequest(valid)).toEqual({
      kind: "ok",
      value: { email: "you@example.com", feedback: "Hello", page: "/blog", turnstileToken: "tok" },
    });
  });

  it("treats missing optional fields as empty", () => {
    expect(parseFeedbackRequest({ feedback: "Hi", turnstileToken: "tok" })).toEqual({
      kind: "ok",
      value: { email: "", feedback: "Hi", page: "", turnstileToken: "tok" },
    });
  });

  it("flags a filled honeypot as spam", () => {
    expect(parseFeedbackRequest({ ...valid, website: "http://spam.example" })).toEqual({
      kind: "spam",
    });
  });

  it("rejects non-object bodies", () => {
    for (const body of [null, "hi", 3, []]) {
      expect(parseFeedbackRequest(body)).toEqual({
        error: "The request body must be a JSON object.",
        kind: "invalid",
      });
    }
  });

  it("rejects empty, non-string, and oversized feedback", () => {
    expect(parseFeedbackRequest({ ...valid, feedback: "   " })).toEqual({
      error: "Feedback is required.",
      kind: "invalid",
    });
    expect(parseFeedbackRequest({ ...valid, feedback: 5 })).toEqual({
      error: "Feedback is required.",
      kind: "invalid",
    });
    expect(
      parseFeedbackRequest({ ...valid, feedback: "a".repeat(FEEDBACK_MAX_LENGTH + 1) }),
    ).toEqual({
      error: `Feedback must be under ${FEEDBACK_MAX_LENGTH} characters.`,
      kind: "invalid",
    });
  });

  it("rejects an invalid or header-injecting email", () => {
    for (const email of ["nope", "a@b.c\r\nBcc: x@y.z", "a".repeat(250) + "@b.co"]) {
      expect(parseFeedbackRequest({ ...valid, email })).toEqual({
        error: "The contact email isn't valid.",
        kind: "invalid",
      });
    }
  });

  it("truncates an overly long page path", () => {
    const result = parseFeedbackRequest({ ...valid, page: "/" + "x".repeat(1000) });
    expect(result.kind === "ok" && result.value.page.length).toBe(200);
  });
});

describe("buildFeedbackEmail", () => {
  const base = {
    date: new Date("2026-12-09T03:00:00Z"),
    feedback: "Love the site ✨\nKeep going",
    from: "feedback@markwiemer.com",
    messageId: "<abc@markwiemer.com>",
    page: "/blog",
    to: "you@example.com",
  };

  it("builds a plain-text UTF-8 message with the expected headers", () => {
    const raw = buildFeedbackEmail({ ...base, email: "" });
    expect(header(raw, "From")).toBe("markwiemer.com feedback <feedback@markwiemer.com>");
    expect(header(raw, "To")).toBe("you@example.com");
    expect(header(raw, "Subject")).toBe("Site feedback");
    expect(header(raw, "Date")).toBe("Wed, 09 Dec 2026 03:00:00 GMT");
    expect(header(raw, "Message-ID")).toBe("<abc@markwiemer.com>");
    expect(header(raw, "MIME-Version")).toBe("1.0");
    expect(header(raw, "Content-Type")).toBe("text/plain; charset=utf-8");
    expect(header(raw, "Content-Transfer-Encoding")).toBe("base64");
    expect(header(raw, "Reply-To")).toBeUndefined();
  });

  it("sets Reply-To when the submitter left an email", () => {
    const raw = buildFeedbackEmail({ ...base, email: "reader@example.org" });
    expect(header(raw, "Reply-To")).toBe("reader@example.org");
  });

  it("includes the feedback, page, and contact email in the body", () => {
    const body = decodeBody(buildFeedbackEmail({ ...base, email: "reader@example.org" }));
    expect(body).toBe(
      "Love the site ✨\nKeep going\n\n---\nPage: /blog\nContact email: reader@example.org\n",
    );
  });

  it("notes when no contact email was given", () => {
    const body = decodeBody(buildFeedbackEmail({ ...base, email: "" }));
    expect(body).toContain("Contact email: (none)");
  });

  it("wraps base64 lines at 76 characters", () => {
    const raw = buildFeedbackEmail({ ...base, email: "", feedback: "a".repeat(500) });
    const lines = raw.split("\r\n\r\n")[1].split("\r\n");
    expect(Math.max(...lines.map((l) => l.length))).toBeLessThanOrEqual(76);
  });
});
