export interface Env {
  DB: D1Database;
  RATE_LIMITER: RateLimit;
  OIDC_ISSUER: string;
  OIDC_JWKS_URL: string;
  OIDC_AUDIENCE: string;
  /** Comma-separated origins allowed by CORS */
  ALLOWED_ORIGINS: string;
}
