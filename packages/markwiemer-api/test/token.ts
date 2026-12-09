import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTPayload } from "jose";

export const issuer = "https://idp.example";
export const audience = "project-123";

/** Test signing key and matching local JWKS */
export async function createTestKeys() {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "test", alg: "RS256" };
  const keys = createLocalJWKSet({ keys: [jwk] });

  async function sign(payload: JWTPayload = {}, expiresIn = "1h") {
    return new SignJWT({ iss: issuer, aud: [audience, "client"], sub: "alice", ...payload })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .sign(privateKey);
  }

  return { keys, sign };
}
