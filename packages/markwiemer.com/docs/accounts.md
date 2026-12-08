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

## Local development

`npm run dev` uses a mock IdP at `http://localhost:8911`. Start it with `npm run mock-idp`.
It signs in `Mock User` without a login screen.

E2E: `npm run e2e:auth` starts both servers and runs [`src/e2e/auth`](../src/e2e/auth).

## Zitadel setup

1. Create a [Zitadel Cloud](https://zitadel.com/zitadel-cloud) instance and a project
1. Add an application, type **User Agent**, authentication method **PKCE**
   ([guide](https://zitadel.com/docs/guides/manage/console/applications))
   - Redirect URIs: `http://localhost:4321/auth/callback`, `https://markwiemer.com/auth/callback`
   - Post logout URIs: `http://localhost:4321/`, `https://markwiemer.com/`
   - Turn on **Development Mode** to allow the `http://localhost` URIs
   - Token settings: **Auth Token Type** `JWT`
1. Login settings ([docs](https://zitadel.com/docs/guides/manage/console/default-settings)):
   - Allow user registration
   - **Force MFA for local authenticated users**
   - Second factors: TOTP, U2F. Turn off OTP Email and OTP SMS
   - Allow passkeys
1. Set `PUBLIC_OIDC_AUTHORITY` (instance URL) and `PUBLIC_OIDC_CLIENT_ID` in the env files
