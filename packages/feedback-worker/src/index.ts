/**
 * Cloudflare Worker entry point: wires the handler to Turnstile's siteverify API
 * and the `send_email` binding. Logic lives in `handler.ts` and `core.ts`.
 */
import { EmailMessage } from "cloudflare:email";
import { handleFeedbackRequest, type WorkerEnv } from "./handler";

/** Runtime bindings: the variables and secrets plus the email binding. */
interface Env extends WorkerEnv {
  /** `send_email` binding with no fixed destination, so no address is committed. */
  EMAIL: SendEmail;
}

/** Turnstile's server-side verification endpoint. */
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Verifies a Turnstile token, returning false on any failure. */
async function verifyTurnstile(token: string, secret: string, ip: string | null): Promise<boolean> {
  if (token === "") return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  const response = await fetch(SITEVERIFY_URL, { body: form, method: "POST" });
  if (!response.ok) return false;
  const result = (await response.json()) as { success?: boolean };
  return result.success === true;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleFeedbackRequest(request, env, {
      log: (event, details) =>
        console.log(JSON.stringify({ event, scope: "[feedback]", ...details })),
      newId: () => crypto.randomUUID(),
      now: () => new Date(),
      sendEmail: async (from, to, raw) => {
        await env.EMAIL.send(new EmailMessage(from, to, raw));
      },
      verifyTurnstile,
    });
  },
} satisfies ExportedHandler<Env>;
