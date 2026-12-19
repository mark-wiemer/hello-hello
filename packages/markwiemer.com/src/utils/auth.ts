/** Subset of OIDC standard claims used for display */
export interface ProfileClaims {
  name?: string;
  given_name?: string;
  preferred_username?: string;
  email?: string;
}

/** Best human-readable name from OIDC claims, falling back to a friendly default */
export function getDisplayName(profile: ProfileClaims): string {
  const candidates = [profile.name, profile.given_name, profile.preferred_username, profile.email];
  return candidates.map((value) => value?.trim()).find((value) => value) ?? "friend";
}

/** OIDC scopes to request. `offline_access` asks for a refresh token. */
export const oidcScope = "openid profile email offline_access";
