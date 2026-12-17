/** @file Completes the OIDC login on `/auth/callback`, then returns to the page the user started on */
import { completeLogIn } from "@/scripts/auth";

try {
  location.replace(await completeLogIn());
} catch (error) {
  console.error("[auth]", error);
  const errorText = document.querySelector<HTMLElement>("#callbackError")!;
  const message = error instanceof Error ? error.message : String(error);
  errorText.textContent = `Something went wrong: ${message}`;
  errorText.hidden = false;
}
