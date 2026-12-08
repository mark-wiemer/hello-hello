// OIDC Authorization Code Flow with PKCE for a public browser client.
// https://www.rfc-editor.org/rfc/rfc10017.html
// https://github.com/authts/oidc-client-ts
import { UserManager, WebStorageStateStore, type User } from "oidc-client-ts";
import { PUBLIC_OIDC_AUTHORITY, PUBLIC_OIDC_CLIENT_ID } from "astro:env/client";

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
    scope: "openid profile email",
    // Keep the session across tabs and page loads
    userStore: new WebStorageStateStore({ store: localStorage }),
  });
  return userManager;
}

/** Current non-expired user, or null */
export async function getUser(): Promise<User | null> {
  const user = await getUserManager().getUser();
  return user && !user.expired ? user : null;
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
