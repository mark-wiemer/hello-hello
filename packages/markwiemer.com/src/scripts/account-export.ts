// Downloads everything markwiemer-api stores about the logged-in user.
// Add any new user data to the API's `/v1/export` route, see AGENTS.md.
import { PUBLIC_TODO_API_URL } from "astro:env/client";
import { getUser } from "./auth";

export const canDownloadMyData = Boolean(PUBLIC_TODO_API_URL);

/** `markwiemer-data-2026-12-19.json`, in the user's local date */
function exportFileName(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `markwiemer-data-${day}.json`;
}

export async function downloadMyData(): Promise<void> {
  const user = await getUser();
  if (!user) throw new Error("Log in again.");
  const response = await fetch(`${PUBLIC_TODO_API_URL}/v1/export`, {
    headers: { Authorization: `Bearer ${user.access_token}` },
  });
  if (!response.ok) throw new Error(`Download failed with HTTP ${response.status}.`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = exportFileName(new Date());
  link.click();
  // Revoke after the browser starts the download
  setTimeout(() => URL.revokeObjectURL(url));
}
