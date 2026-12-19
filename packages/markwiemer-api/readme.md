# markwiemer-api

API for [markwiemer.com](../markwiemer.com/readme.md) user data, starting with todo sync.
[Cloudflare Workers](https://developers.cloudflare.com/workers/) +
[D1](https://developers.cloudflare.com/d1/) + [Hono](https://hono.dev),
configured in [`cloudflare.config.ts`](cloudflare.config.ts) for the
[`cf` CLI](https://developers.cloudflare.com/cf/).

## Design

- Auth: OIDC access tokens (JWT) from Zitadel, checked with
  [`jose`](https://github.com/panva/jose) against the issuer's JWKS (`iss`, `aud`, `exp`).
  Users are keyed by `iss` + `sub`.
- Storage: `TaskRepository` port ([`src/repository.ts`](src/repository.ts)) with a D1 adapter.
  Every query filters on the user.
- Sync: `POST /v1/sync {cursor, changes}` returns `{changes, cursor}`.
  Per-task last-write-wins on `updatedAt`. Deletes are tombstones. The cursor is a per-user
  server revision.
- Export: `GET /v1/export` returns everything stored about the user, for "download my data".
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
1. Create the D1 database `markwiemer-todo` and put its ID in
   [`cloudflare.config.ts`](cloudflare.config.ts) and the deploy workflow (done)
1. Fill in the Zitadel values in `cloudflare.config.ts` (done):
   issuer URL, JWKS URL (`<issuer>/oauth/v2/keys`), and project ID (access token audience)
1. Create an API token with **Workers Scripts: Edit** and **D1: Edit**
   ([`cf` in CI](https://developers.cloudflare.com/cf/ci/))
1. Add repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`
1. Run the "markwiemer-api - Deploy" workflow
1. Optional: a custom domain such as `api.markwiemer.com` needs the domain's DNS on Cloudflare.
   Otherwise use the `*.workers.dev` URL.
