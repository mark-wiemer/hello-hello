// Validates OIDC access tokens (JWT) from the identity provider.
// https://github.com/panva/jose/blob/main/docs/jwt/verify/functions/jwtVerify.md
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import type { UserKey } from "./repository";

export type TokenVerifier = (authorization: string | undefined) => Promise<UserKey | null>;

export interface VerifierOptions {
  issuer: string;
  audience: string;
  keys: JWTVerifyGetKey;
}

export function createTokenVerifier({ issuer, audience, keys }: VerifierOptions): TokenVerifier {
  return async (authorization) => {
    const match = /^Bearer (\S+)$/.exec(authorization ?? "");
    if (!match) return null;
    try {
      const { payload } = await jwtVerify(match[1], keys, {
        issuer,
        audience,
        algorithms: ["RS256", "ES256", "EdDSA"],
      });
      if (typeof payload.iss !== "string" || typeof payload.sub !== "string") return null;
      return { iss: payload.iss, sub: payload.sub };
    } catch {
      return null;
    }
  };
}

// One remote key set per URL per isolate, so keys are cached between requests
const remoteKeySets = new Map<string, JWTVerifyGetKey>();

export function getRemoteKeys(jwksUrl: string): JWTVerifyGetKey {
  let keys = remoteKeySets.get(jwksUrl);
  if (!keys) remoteKeySets.set(jwksUrl, (keys = createRemoteJWKSet(new URL(jwksUrl))));
  return keys;
}
