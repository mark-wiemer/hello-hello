/**
 * Tests for the request handler with fake Turnstile, email, clock, and logger dependencies.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleFeedbackRequest, type HandlerDeps, type WorkerEnv } from "./handler";

const ORIGIN = "https://markwiemer.com";

const env: WorkerEnv = {
  ALLOWED_ORIGINS: `${ORIGIN},http://localhost:4321`,
  FEEDBACK_FROM: "feedback@markwiemer.com",
  FEEDBACK_TO: "you@example.com",
  TURNSTILE_SECRET: "secret",
};

let deps: HandlerDeps & {
  sendEmail: ReturnType<typeof vi.fn>;
  verifyTurnstile: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  deps = {
    log: vi.fn(),
    newId: () => "id-1",
    now: () => new Date("2026-12-09T03:00:00Z"),
    sendEmail: vi.fn(async () => {}),
    verifyTurnstile: vi.fn(async () => true),
  };
});

/** Builds a POST request from `origin` with a JSON body. */
function post(body: unknown, origin: string | null = ORIGIN, extra: HeadersInit = {}): Request {
  const headers = new Headers({ "content-type": "application/json", ...extra });
  if (origin) headers.set("origin", origin);
  return new Request("https://feedback.example/", {
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers,
    method: "POST",
  });
}

const validBody = { email: "", feedback: "Hi", page: "/", turnstileToken: "tok", website: "" };

describe("handleFeedbackRequest", () => {
  it("answers CORS preflight for allowed origins", async () => {
    const response = await handleFeedbackRequest(
      new Request("https://feedback.example/", { headers: { origin: ORIGIN }, method: "OPTIONS" }),
      env,
      deps,
    );
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe(ORIGIN);
  });

  it("refuses preflight and posts from other origins", async () => {
    const preflight = await handleFeedbackRequest(
      new Request("https://feedback.example/", {
        headers: { origin: "https://evil.com" },
        method: "OPTIONS",
      }),
      env,
      deps,
    );
    expect(preflight.status).toBe(403);
    const response = await handleFeedbackRequest(post(validBody, "https://evil.com"), env, deps);
    expect(response.status).toBe(403);
    expect(deps.sendEmail).not.toHaveBeenCalled();
  });

  it("rejects methods other than POST and OPTIONS", async () => {
    const response = await handleFeedbackRequest(
      new Request("https://feedback.example/", { headers: { origin: ORIGIN } }),
      env,
      deps,
    );
    expect(response.status).toBe(405);
  });

  it("sends the email to the secret destination after Turnstile passes", async () => {
    const response = await handleFeedbackRequest(
      post({ ...validBody, email: "reader@example.org" }, ORIGIN, {
        "cf-connecting-ip": "1.2.3.4",
      }),
      env,
      deps,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("access-control-allow-origin")).toBe(ORIGIN);
    expect(deps.verifyTurnstile).toHaveBeenCalledWith("tok", "secret", "1.2.3.4");
    const [from, to, raw] = deps.sendEmail.mock.calls[0];
    expect(from).toBe("feedback@markwiemer.com");
    expect(to).toBe("you@example.com");
    expect(raw).toContain("Reply-To: reader@example.org");
    expect(raw).toContain("Message-ID: <id-1@markwiemer.com>");
  });

  it("quietly accepts honeypot submissions without sending", async () => {
    const response = await handleFeedbackRequest(
      post({ ...validBody, website: "spam" }),
      env,
      deps,
    );
    expect(response.status).toBe(200);
    expect(deps.verifyTurnstile).not.toHaveBeenCalled();
    expect(deps.sendEmail).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON and invalid fields", async () => {
    const malformed = await handleFeedbackRequest(post("{"), env, deps);
    expect(malformed.status).toBe(400);
    expect(await malformed.json()).toEqual({ error: "The request body isn't valid JSON." });

    const invalid = await handleFeedbackRequest(post({ ...validBody, feedback: "" }), env, deps);
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ error: "Feedback is required." });
  });

  it("rejects oversized bodies", async () => {
    const response = await handleFeedbackRequest(
      post({ ...validBody, feedback: "a".repeat(50_000) }),
      env,
      deps,
    );
    expect(response.status).toBe(413);
  });

  it("rejects a failed Turnstile check", async () => {
    deps.verifyTurnstile.mockResolvedValue(false);
    const response = await handleFeedbackRequest(post(validBody), env, deps);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Turnstile check failed." });
    expect(deps.sendEmail).not.toHaveBeenCalled();
  });

  it("fails closed when secrets are missing", async () => {
    for (const missing of ["FEEDBACK_TO", "TURNSTILE_SECRET"] as const) {
      const response = await handleFeedbackRequest(
        post(validBody),
        { ...env, [missing]: undefined },
        deps,
      );
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "The feedback service isn't set up yet." });
    }
    expect(deps.sendEmail).not.toHaveBeenCalled();
  });

  it("reports email delivery failures without leaking details", async () => {
    deps.sendEmail.mockRejectedValue(new Error("destination you@example.com not verified"));
    const response = await handleFeedbackRequest(post(validBody), env, deps);
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "The email couldn't be sent." });
  });

  it("never logs the destination address or feedback text", async () => {
    await handleFeedbackRequest(post({ ...validBody, feedback: "secret words" }), env, deps);
    const logged = JSON.stringify(vi.mocked(deps.log).mock.calls);
    expect(logged).not.toContain("you@example.com");
    expect(logged).not.toContain("secret words");
  });
});
