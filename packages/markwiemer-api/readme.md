# markwiemer-api

API for [markwiemer.com](../markwiemer.com/readme.md) user data, starting with todo sync.
[Cloudflare Workers](https://developers.cloudflare.com/workers/) +
[D1](https://developers.cloudflare.com/d1/) + [Hono](https://hono.dev).

## Design

- Auth: OIDC access tokens (JWT) from Zitadel, checked with
  [`jose`](https://github.com/panva/jose) against the issuer's JWKS (`iss`, `aud`, `exp`).
  Users are keyed by `iss` + `sub`.
- Storage: `TaskRepository` port ([`src/repository.ts`](src/repository.ts)) with a D1 adapter.
  Every query filters on the user.
- Sync: `POST /v1/sync {cursor, changes}` returns `{changes, cursor}`.
  Per-task last-write-wins on `updatedAt`. Deletes are tombstones. The cursor is a per-user
  server revision.
- Guards: CORS allowlist, per-user [rate limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/),
  body, task, and per-user count limits ([`src/sync-request.ts`](src/sync-request.ts)).

## Local development

```sh
npm install
npm run db:migrate:dev
npm run dev # http://localhost:8787, uses the markwiemer.com mock IdP on :8911
```

Start the mock IdP from `../markwiemer.com` with `npm run mock-idp`.

`npm test` runs unit tests and repository contract tests against a local D1.

## Cloudflare setup (one time)

1. Create a Cloudflare account
1. `npx wrangler d1 create markwiemer-todo` and copy the `database_id` into
   [`wrangler.jsonc`](wrangler.jsonc)
1. Fill in the `REPLACE-ME` values in `wrangler.jsonc` from Zitadel:
   issuer URL, JWKS URL (`<issuer>/oauth/v2/keys`), and project ID (access token audience)
1. Create an API token with **Workers Scripts: Edit** and **D1: Edit**
1. Add repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`
1. Run the "markwiemer-api - Deploy" workflow
1. Optional: a custom domain such as `api.markwiemer.com` needs the domain's DNS on Cloudflare.
   Otherwise use the `*.workers.dev` URL.
