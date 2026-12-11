/**
 * Pure core of the feedback worker: origin allowlisting, request parsing,
 * honeypot detection, and raw MIME email construction.
 * Nothing here touches the network or Cloudflare APIs, so it is fully unit tested.
 */

/** Maximum feedback length in characters, matched by the site form. */
export const FEEDBACK_MAX_LENGTH = 5000;

/** Longest accepted contact email, per RFC 5321's path limit. */
const EMAIL_MAX_LENGTH = 254;

/** Longest page path kept in the email; longer paths are truncated. */
const PAGE_MAX_LENGTH = 200;

/**
 * Loose email check: something@something.tld with no whitespace.
 * - `[^\s@]+` one or more characters that are neither whitespace nor `@` (local part)
 * - `@` literal separator
 * - `[^\s@]+\.[^\s@]+` a domain containing at least one dot
 * Anchored with `^...$`, and `\s` covers CR and LF, so header injection never passes.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Splits a comma-separated origin list, as stored in the `ALLOWED_ORIGINS` var. */
export function parseAllowedOrigins(list: string): string[] {
  return list
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin !== "");
}

/** True when `origin` exactly matches an allowlisted origin. */
export function isAllowedOrigin(origin: string | null, allowed: readonly string[]): boolean {
  return origin !== null && allowed.includes(origin);
}

/** CORS response headers: allow-origin is only present for allowlisted origins. */
export function corsHeaders(
  origin: string | null,
  allowed: readonly string[],
): Record<string, string> {
  if (!isAllowedOrigin(origin, allowed)) return { vary: "Origin" };
  return {
    "access-control-allow-headers": "content-type",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-origin": origin as string,
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

/** A validated feedback submission. */
export interface FeedbackSubmission {
  /** Submitter's contact email, or "" when omitted. */
  email: string;
  feedback: string;
  /** Path of the page the feedback came from, or "". */
  page: string;
  turnstileToken: string;
}

/** Outcome of {@link parseFeedbackRequest}. */
export type ParseResult =
  | { kind: "ok"; value: FeedbackSubmission }
  | { kind: "spam" }
  | { error: string; kind: "invalid" };

/** Returns `value` trimmed when it's a string, otherwise "". */
function trimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Validates a parsed JSON body from the site form.
 * A filled honeypot (`website`) yields `spam` so the caller can drop it quietly.
 */
export function parseFeedbackRequest(body: unknown): ParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { error: "The request body must be a JSON object.", kind: "invalid" };
  }
  const fields = body as Record<string, unknown>;

  if (trimmedString(fields.website) !== "") return { kind: "spam" };

  const feedback = trimmedString(fields.feedback);
  if (feedback === "") return { error: "Feedback is required.", kind: "invalid" };
  if (feedback.length > FEEDBACK_MAX_LENGTH) {
    return { error: `Feedback must be under ${FEEDBACK_MAX_LENGTH} characters.`, kind: "invalid" };
  }

  const email = trimmedString(fields.email);
  if (email !== "" && (email.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email))) {
    return { error: "The contact email isn't valid.", kind: "invalid" };
  }

  return {
    kind: "ok",
    value: {
      email,
      feedback,
      page: trimmedString(fields.page).slice(0, PAGE_MAX_LENGTH),
      turnstileToken: trimmedString(fields.turnstileToken),
    },
  };
}

/** Inputs for {@link buildFeedbackEmail}. */
export interface FeedbackEmailInput {
  date: Date;
  /** Submitter's contact email, or "". Used as Reply-To when present. */
  email: string;
  feedback: string;
  /** Sender address on a domain with Cloudflare Email Routing. */
  from: string;
  /** Message-ID header value, including angle brackets. */
  messageId: string;
  page: string;
  /** Verified destination address, read from a secret. */
  to: string;
}

/** Encodes text as UTF-8 base64, wrapped at 76 characters per RFC 2045. */
function base64Lines(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const encoded = btoa(binary);
  return (encoded.match(/.{1,76}/g) ?? [""]).join("\r\n");
}

/** Builds a raw RFC 5322 plain-text message for the `send_email` binding. */
export function buildFeedbackEmail(input: FeedbackEmailInput): string {
  const headers = [
    `From: markwiemer.com feedback <${input.from}>`,
    `To: ${input.to}`,
    ...(input.email !== "" && EMAIL_PATTERN.test(input.email) ? [`Reply-To: ${input.email}`] : []),
    "Subject: Site feedback",
    `Date: ${input.date.toUTCString()}`,
    `Message-ID: ${input.messageId}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
  ];
  const body = [
    input.feedback,
    "",
    "---",
    `Page: ${input.page || "(unknown)"}`,
    `Contact email: ${input.email || "(none)"}`,
    "",
  ].join("\n");
  return `${headers.join("\r\n")}\r\n\r\n${base64Lines(body)}\r\n`;
}
