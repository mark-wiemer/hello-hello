/**
 * Unit tests for the pure feedback form helpers in `feedback.ts`.
 */
import { describe, expect, it } from "vitest";
import {
  FEEDBACK_MAX_LENGTH,
  buildFeedbackPayload,
  formatFeedbackError,
  validateFeedback,
} from "./feedback";

describe("validateFeedback", () => {
  it("accepts feedback without an email", () => {
    expect(validateFeedback({ feedback: "Nice site", email: "" })).toEqual({ ok: true });
  });

  it("accepts feedback with a plausible email", () => {
    expect(validateFeedback({ feedback: "Nice site", email: "a@b.co" })).toEqual({ ok: true });
  });

  it("rejects empty or whitespace-only feedback", () => {
    expect(validateFeedback({ feedback: "", email: "" })).toEqual({
      ok: false,
      field: "feedback",
      message: "Enter some feedback.",
    });
    expect(validateFeedback({ feedback: "  \n ", email: "" }).ok).toBe(false);
  });

  it("rejects feedback over the maximum length", () => {
    const result = validateFeedback({ feedback: "a".repeat(FEEDBACK_MAX_LENGTH + 1), email: "" });
    expect(result).toEqual({
      ok: false,
      field: "feedback",
      message: `Keep feedback under ${FEEDBACK_MAX_LENGTH} characters.`,
    });
  });

  it("accepts feedback at exactly the maximum length", () => {
    expect(validateFeedback({ feedback: "a".repeat(FEEDBACK_MAX_LENGTH), email: "" }).ok).toBe(
      true,
    );
  });

  it("rejects an implausible email", () => {
    for (const email of ["nope", "a@b", "a b@c.d", "a@b.c\nBcc: x@y.z"]) {
      expect(validateFeedback({ feedback: "Hi", email })).toEqual({
        ok: false,
        field: "email",
        message: "Enter a valid email, or leave it blank.",
      });
    }
  });
});

describe("buildFeedbackPayload", () => {
  it("trims values and includes every field the worker expects", () => {
    expect(
      buildFeedbackPayload({
        feedback: "  Great post \n",
        email: " a@b.co ",
        website: "",
        turnstileToken: "token",
        page: "/blog/x",
      }),
    ).toEqual({
      email: "a@b.co",
      feedback: "Great post",
      page: "/blog/x",
      turnstileToken: "token",
      website: "",
    });
  });

  it("keeps honeypot content so the worker can reject it", () => {
    const payload = buildFeedbackPayload({
      feedback: "Hi",
      email: "",
      website: "spam.example",
      turnstileToken: "",
      page: "/",
    });
    expect(payload.website).toBe("spam.example");
  });
});

describe("formatFeedbackError", () => {
  it("prefixes errors as the site guidelines require", () => {
    expect(formatFeedbackError("network down")).toBe("Something went wrong: network down");
  });
});
