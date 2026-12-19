# User accounts

Status: in development. Gated by `PUBLIC_AUTH_ENABLED`
(`true` in [`.env.development`](../.env.development), `false` in [`.env.production`](../.env.production)).

## How it works

- The site is a static OIDC **public client** using **Authorization Code Flow with PKCE**
  ([RFC 10017](https://www.rfc-editor.org/rfc/rfc10017.html)) via
  [`oidc-client-ts`](https://github.com/authts/oidc-client-ts).
- [Zitadel](https://zitadel.com/docs) hosts sign-up, login, and 2FA.
- Code: [`src/scripts/auth.ts`](../src/scripts/auth.ts),
  [`src/components/ProfileSection.astro`](../src/components/ProfileSection.astro),
  [`src/pages/auth/[page].astro`](../src/pages/auth/[page].astro)

## Todo sync

- Logged-in users' tasks live under their own localStorage key and sync with
  [markwiemer-api](../../markwiemer-api/readme.md) every 30 seconds, at page load,
  and when the page is hidden.
- [`src/scripts/todo/sync.ts`](../src/scripts/todo/sync.ts): diffs local tasks against the last
  synced state and merges server changes. Per-task last-write-wins; deletes are tombstones.
  Changes are stamped at sync time, so "last write" is accurate to about 30 seconds.
- First login on a device copies that device's tasks into the account.
  Logging out switches back to the device's own list.
- Sandbox tasks never sync.

## Terms, privacy, and data export

- [`/terms`](../src/pages/terms.astro) holds the terms and the privacy notice on one page.
  The site menu links to it as "Terms and privacy", which includes the word "privacy" for
  [CalOPPA](https://law.justia.com/codes/california/code-bpc/division-8/chapter-22/section-22577/).
- Login asks users to accept the terms and to consent to data storage with two separate checkboxes,
  so consent isn't bundled with the terms ([GDPR Article 7(2)](https://gdpr-text.com/en/read/article-7/)).
- "Download my data" in the profile section saves the API's `GET /v1/export` response as JSON
  ([GDPR Article 20](https://gdpr-text.com/en/read/article-20/)).
  Every new kind of user data must go in that export, see [AGENTS.md](../AGENTS.md#user-data).

## Local development

`npm run dev` uses a mock IdP at `http://localhost:8911` and the API at `http://localhost:8787`.
Start them with `npm run mock-idp` and `npm run api:dev`.
The mock IdP signs in `Mock User` without a login screen.

E2E: `npm run e2e:auth` starts all three servers and runs [`src/e2e/auth`](../src/e2e/auth).

## Zitadel setup

1. Create a [Zitadel Cloud](https://zitadel.com/zitadel-cloud) instance and a project
1. Add an application, type **User Agent**, authentication method **PKCE**
   ([guide](https://zitadel.com/docs/guides/manage/console/applications))
   - Redirect URIs: `http://localhost:4321/auth/callback`, `https://markwiemer.com/auth/callback`
   - Post logout URIs: `http://localhost:4321/`, `https://markwiemer.com/`
   - Turn on **Development Mode** to allow the `http://localhost` URIs
   - Token settings: **Auth Token Type** `JWT`
   - Grant types: tick **Refresh Token**, so users stay logged in after the access token expires
1. Login settings ([docs](https://zitadel.com/docs/guides/manage/console/default-settings)):
   - Allow user registration
   - **Force MFA for local authenticated users**
   - Second factors: TOTP, U2F. Turn off OTP Email and OTP SMS
   - Allow passkeys
1. Set `PUBLIC_OIDC_AUTHORITY` (instance URL) and `PUBLIC_OIDC_CLIENT_ID` in the env files
1. Set up the API, see [markwiemer-api](../../markwiemer-api/readme.md#cloudflare-setup-one-time),
   then set `PUBLIC_TODO_API_URL`
