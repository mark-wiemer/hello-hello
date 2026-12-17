// OIDC Authorization Code Flow with PKCE for a public browser client.
// https://www.rfc-editor.org/rfc/rfc10017.html
// https://github.com/authts/oidc-client-ts
import { UserManager, WebStorageStateStore, type User } from "oidc-client-ts";
import { PUBLIC_OIDC_AUTHORITY, PUBLIC_OIDC_CLIENT_ID } from "astro:env/client";
import { oidcScope } from "@/utils/auth";

export const callbackPath = "/auth/callback";

let userManager: UserManager | undefined;

export function getUserManager(): UserManager {
  if (!PUBLIC_OIDC_AUTHORITY || !PUBLIC_OIDC_CLIENT_ID) {
    throw new Error("PUBLIC_OIDC_AUTHORITY and PUBLIC_OIDC_CLIENT_ID must be set.");
  }
  userManager ??= new UserManager({
    authority: PUBLIC_OIDC_AUTHORITY,
    client_id: PUBLIC_OIDC_CLIENT_ID,
    redirect_uri: `${location.origin}${callbackPath}`,
    post_logout_redirect_uri: `${location.origin}/`,
    scope: oidcScope,
    // Renews the access token shortly before it expires, with the refresh token when there is one
    // https://authts.github.io/oidc-client-ts/interfaces/UserManagerSettings.html#automaticsilentrenew
    automaticSilentRenew: true,
    // Keep the session across tabs and page loads
    userStore: new WebStorageStateStore({ store: localStorage }),
  });
  return userManager;
}

/** Shared refresh, so callers on one page don't spend the same refresh token twice */
let refreshing: Promise<User | null> | undefined;

/**
 * Current non-expired user, or null.
 * Uses the refresh token when the access token expired while the page was closed or asleep.
 */
export async function getUser(): Promise<User | null> {
  const manager = getUserManager();
  const user = await manager.getUser();
  if (!user) return null;
  if (!user.expired) return user;
  if (!user.refresh_token) return null;
  refreshing ??= manager
    .signinSilent()
    .catch(async (error: unknown) => {
      console.warn("[auth] Refresh failed, logging out locally", error);
      await manager.removeUser();
      return null;
    })
    .finally(() => {
      refreshing = undefined;
    });
  return refreshing;
}

export async function logIn(): Promise<void> {
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  await getUserManager().signinRedirect({ state: { returnTo } });
}

export async function logOut(): Promise<void> {
  const manager = getUserManager();
  const user = await manager.getUser();
  await manager.removeUser();
  await manager.signoutRedirect({ id_token_hint: user?.id_token });
}

/** Completes login on the callback page and returns the path to go back to */
export async function completeLogIn(): Promise<string> {
  const user = await getUserManager().signinRedirectCallback();
  const returnTo = (user.state as { returnTo?: unknown } | undefined)?.returnTo;
  // Only allow same-site paths to avoid an open redirect
  return typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//")
    ? returnTo
    : "/";
}
