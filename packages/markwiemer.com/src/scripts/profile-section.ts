/** @file Shows the profile section's login state, login consent, and its buttons */
import { canDownloadMyData, downloadMyData } from "@/scripts/account-export";
import { getUser, logIn, logOut } from "@/scripts/auth";
import { getDisplayName } from "@/utils/auth";

const content = document.querySelector<HTMLElement>("#profileContent")!;
const greeting = document.querySelector<HTMLElement>("#profileGreeting")!;
const comingSoon = document.querySelector<HTMLElement>("#profileComingSoon")!;
const consent = document.querySelector<HTMLElement>("#profileConsent")!;
const consentBoxes = [
  document.querySelector<HTMLInputElement>("#profileAcceptTerms")!,
  document.querySelector<HTMLInputElement>("#profileConsentPrivacy")!,
];
const download = document.querySelector<HTMLButtonElement>("#profileDownload")!;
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
    download.hidden = !canDownloadMyData;
    download.addEventListener("click", () => {
      download.disabled = true;
      downloadMyData()
        .catch(showError)
        .finally(() => {
          download.disabled = false;
        });
    });
  } else {
    // Terms and privacy consent are separate, so consent isn't bundled with the terms
    // https://gdpr-text.com/en/read/article-7/
    const updateAction = () => {
      action.disabled = !consentBoxes.every((box) => box.checked);
    };
    for (const box of consentBoxes) box.addEventListener("change", updateAction);
    updateAction();
    consent.hidden = false;
  }
  action.addEventListener("click", () => {
    action.disabled = true;
    (user ? logOut() : logIn()).catch((error) => {
      action.disabled = !user && !consentBoxes.every((box) => box.checked);
      showError(error);
    });
  });
  content.hidden = false;
} catch (error) {
  showError(error);
}
