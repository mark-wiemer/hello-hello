/**
 * Pure helpers for the site's "feedback" form:
 * configuration constants, input validation, request payload construction,
 * and error copy. No DOM or network access, so everything here is unit tested.
 */

/**
 * URL of the feedback worker (see `packages/feedback-worker`).
 * Override at build time with `PUBLIC_FEEDBACK_ENDPOINT`.
 * The default is a placeholder until the worker is deployed at that address.
 */
export const FEEDBACK_ENDPOINT: string =
  import.meta.env?.PUBLIC_FEEDBACK_ENDPOINT || "https://feedback.markwiemer.com";

/**
 * Cloudflare Turnstile site key, public by design.
 * Set at build time with `PUBLIC_TURNSTILE_SITE_KEY`.
 * When empty, the form renders no widget and sends an empty token.
 */
export const TURNSTILE_SITE_KEY: string = import.meta.env?.PUBLIC_TURNSTILE_SITE_KEY || "";

/** Maximum feedback length in characters, matched by the worker. */
export const FEEDBACK_MAX_LENGTH = 5000;

/**
 * Loose email check: something@something.tld with no whitespace.
 * - `[^\s@]+` one or more characters that are neither whitespace nor `@` (local part)
 * - `@` literal separator
 * - `[^\s@]+\.[^\s@]+` a domain containing at least one dot
 * Anchored with `^...$` so newlines (header injection) never pass.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Raw values a person typed into the form. */
export interface FeedbackInput {
  email: string;
  feedback: string;
}

/** Result of {@link validateFeedback}: success, or the first invalid field. */
export type FeedbackValidation =
  | { ok: true }
  | { field: "email" | "feedback"; message: string; ok: false };

/** Checks the form values, returning the first problem found. */
export function validateFeedback(input: FeedbackInput): FeedbackValidation {
  const feedback = input.feedback.trim();
  if (feedback.length === 0) {
    return { field: "feedback", message: "Enter some feedback.", ok: false };
  }
  if (feedback.length > FEEDBACK_MAX_LENGTH) {
    return {
      field: "feedback",
      message: `Keep feedback under ${FEEDBACK_MAX_LENGTH} characters.`,
      ok: false,
    };
  }
  const email = input.email.trim();
  if (email !== "" && !EMAIL_PATTERN.test(email)) {
    return { field: "email", message: "Enter a valid email, or leave it blank.", ok: false };
  }
  return { ok: true };
}

/** Everything needed to build the request body. */
export interface FeedbackPayloadInput extends FeedbackInput {
  /** Path of the page the person was on. */
  page: string;
  /** Token from the Turnstile widget, or empty when no widget is configured. */
  turnstileToken: string;
  /** Honeypot value: people leave it empty, bots often fill it. */
  website: string;
}

/** JSON body sent to {@link FEEDBACK_ENDPOINT}. */
export interface FeedbackPayload {
  email: string;
  feedback: string;
  page: string;
  turnstileToken: string;
  website: string;
}

/** Builds the JSON body for the feedback worker, trimming typed values. */
export function buildFeedbackPayload(input: FeedbackPayloadInput): FeedbackPayload {
  return {
    email: input.email.trim(),
    feedback: input.feedback.trim(),
    page: input.page,
    turnstileToken: input.turnstileToken,
    website: input.website,
  };
}

/** Prefixes an error detail as the site copy guidelines require. */
export function formatFeedbackError(detail: string): string {
  return `Something went wrong: ${detail}`;
}
