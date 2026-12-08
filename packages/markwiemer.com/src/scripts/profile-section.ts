/** @file Shows the profile section's login state and its Log in or Log out button */
import { getUser, logIn, logOut } from "@/scripts/auth";
import { getDisplayName } from "@/utils/auth";

const content = document.querySelector<HTMLElement>("#profileContent")!;
const greeting = document.querySelector<HTMLElement>("#profileGreeting")!;
const comingSoon = document.querySelector<HTMLElement>("#profileComingSoon")!;
const action = document.querySelector<HTMLButtonElement>("#profileAction")!;
const errorText = document.querySelector<HTMLElement>("#profileError")!;

function showError(error: unknown) {
  console.error("[auth]", error);
  const message = error instanceof Error ? error.message : String(error);
  errorText.textContent = `Something went wrong: ${message}`;
  errorText.hidden = false;
}

try {
  const user = await getUser();
  if (user) {
    greeting.textContent = `Hello, ${getDisplayName(user.profile)}`;
    greeting.hidden = false;
    comingSoon.hidden = false;
    action.textContent = "Log out";
  }
  action.addEventListener("click", () => {
    action.disabled = true;
    (user ? logOut() : logIn()).catch((error) => {
      action.disabled = false;
      showError(error);
    });
  });
  content.hidden = false;
} catch (error) {
  showError(error);
}
