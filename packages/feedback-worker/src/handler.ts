/**
 * HTTP handler for feedback submissions.
 * Side effects (Turnstile verification, email sending, time, ids, logging)
 * are injected so the whole flow is unit tested without Cloudflare.
 */
import {
  buildFeedbackEmail,
  corsHeaders,
  isAllowedOrigin,
  parseAllowedOrigins,
  parseFeedbackRequest,
} from "./core";

/** Largest accepted request body in characters; well above a maximal submission. */
const BODY_MAX_LENGTH = 20_000;

/** Variables and secrets the worker reads. Secrets are optional so a missing one fails closed. */
export interface WorkerEnv {
  /** Comma-separated origins allowed to post, from `wrangler.toml`. */
  ALLOWED_ORIGINS: string;
  /** Sender address on a domain with Cloudflare Email Routing, from `wrangler.toml`. */
  FEEDBACK_FROM: string;
  /** Destination address. Secret: never commit it. */
  FEEDBACK_TO?: string;
  /** Turnstile secret key. Secret: never commit it. */
  TURNSTILE_SECRET?: string;
}

/** Injected side effects. */
export interface HandlerDeps {
  /** Structured debug log. Never pass addresses or feedback text. */
  log(event: string, details?: Record<string, unknown>): void;
  /** Returns a unique id for the Message-ID header. */
  newId(): string;
  now(): Date;
  sendEmail(from: string, to: string, raw: string): Promise<void>;
  verifyTurnstile(token: string, secret: string, ip: string | null): Promise<boolean>;
}

/** Builds a JSON response with CORS headers. */
function json(body: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    headers: { ...cors, "content-type": "application/json" },
    status,
  });
}

/** Handles one request to the worker. */
export async function handleFeedbackRequest(
  request: Request,
  env: WorkerEnv,
  deps: HandlerDeps,
): Promise<Response> {
  const allowed = parseAllowedOrigins(env.ALLOWED_ORIGINS);
  const origin = request.headers.get("origin");
  const cors = corsHeaders(origin, allowed);

  if (request.method === "OPTIONS") {
    const ok = isAllowedOrigin(origin, allowed);
    deps.log("preflight", { allowed: ok, origin });
    return new Response(null, { headers: cors, status: ok ? 204 : 403 });
  }
  if (request.method !== "POST") {
    return json({ error: "Use POST." }, 405, cors);
  }
  if (!isAllowedOrigin(origin, allowed)) {
    deps.log("forbidden origin", { origin });
    return json({ error: "This origin isn't allowed." }, 403, cors);
  }
  if (!env.FEEDBACK_TO || !env.TURNSTILE_SECRET) {
    deps.log("missing secret", {
      hasDestination: Boolean(env.FEEDBACK_TO),
      hasTurnstileSecret: Boolean(env.TURNSTILE_SECRET),
    });
    return json({ error: "The feedback service isn't set up yet." }, 500, cors);
  }

  const text = await request.text();
  if (text.length > BODY_MAX_LENGTH) {
    deps.log("too large", { length: text.length });
    return json({ error: "The request is too large." }, 413, cors);
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    deps.log("bad json");
    return json({ error: "The request body isn't valid JSON." }, 400, cors);
  }

  const parsed = parseFeedbackRequest(body);
  if (parsed.kind === "spam") {
    // Answer like a success so bots learn nothing.
    deps.log("honeypot");
    return json({ ok: true }, 200, cors);
  }
  if (parsed.kind === "invalid") {
    deps.log("invalid", { error: parsed.error });
    return json({ error: parsed.error }, 400, cors);
  }

  const ip = request.headers.get("cf-connecting-ip");
  if (!(await deps.verifyTurnstile(parsed.value.turnstileToken, env.TURNSTILE_SECRET, ip))) {
    deps.log("turnstile failed");
    return json({ error: "Turnstile check failed." }, 400, cors);
  }

  const domain = env.FEEDBACK_FROM.split("@")[1] ?? "localhost";
  const raw = buildFeedbackEmail({
    date: deps.now(),
    email: parsed.value.email,
    feedback: parsed.value.feedback,
    from: env.FEEDBACK_FROM,
    messageId: `<${deps.newId()}@${domain}>`,
    page: parsed.value.page,
    to: env.FEEDBACK_TO,
  });

  try {
    await deps.sendEmail(env.FEEDBACK_FROM, env.FEEDBACK_TO, raw);
  } catch (error) {
    // Error text can include the destination, so log only its type.
    deps.log("send failed", { name: error instanceof Error ? error.name : typeof error });
    return json({ error: "The email couldn't be sent." }, 502, cors);
  }

  deps.log("sent", {
    hasReplyTo: parsed.value.email !== "",
    length: parsed.value.feedback.length,
    page: parsed.value.page,
  });
  return json({ ok: true }, 200, cors);
}
