AI-generated: 

# feedback-worker

Cloudflare Worker behind the "feedback" dialog on markwiemer.com.
It accepts the form's JSON,
checks a honeypot field and a Cloudflare Turnstile token,
and emails the feedback to a single destination address.

The destination address lives only in a Worker secret
and in the Cloudflare dashboard,
so it never appears in this repo, the site, or the browser.

## Layout

- `src/core.ts`: pure functions for origins, request parsing, and the raw email
- `src/handler.ts`: request flow, with side effects injected for testing
- `src/index.ts`: entry point that wires Turnstile and the `send_email` binding
- `wrangler.toml`: config with public values only

## Commands

- `npm test`: run unit tests in watch mode
- `npm run validate:ci`: type check and run unit tests once, as CI does
- `npm run dev`: run locally with `wrangler dev`
- `npm run deploy`: deploy with `wrangler deploy`

Wrangler is Cloudflare's CLI for developing and deploying Workers.
It's a dev dependency, so run it with `npx wrangler`.
For `wrangler dev`, allow the `workerd` install script first:
`npm install-scripts approve workerd`, then `npm ci`.

## One-time setup

1. Add `markwiemer.com` to Cloudflare as a zone,
   so Cloudflare manages its DNS.
1. In the dashboard, open **Email** > **Email Routing** for `markwiemer.com`
   and enable it.
   Cloudflare adds the MX and SPF records it needs.
1. In **Email Routing** > **Destination addresses**,
   add your personal address and click the link in the verification email.
   The address stays private to your Cloudflare account.
   The `send_email` binding only delivers to verified destinations.
1. In **Turnstile**, add a widget for `markwiemer.com` and `localhost`.
   Copy its site key and secret key.
1. Log in and store the secrets:

   ```sh
   npx wrangler login
   npx wrangler secret put FEEDBACK_TO
   npx wrangler secret put TURNSTILE_SECRET
   ```

   Paste your personal address for `FEEDBACK_TO`
   and the Turnstile secret key for `TURNSTILE_SECRET`.
1. Deploy with `npm run deploy`.
1. In **Workers** > `feedback-worker` > **Settings** > **Domains & Routes**,
   add the custom domain `feedback.markwiemer.com`,
   or note the `workers.dev` URL instead.
1. Build the site with these public values,
   for example as GitHub Actions variables in the deploy workflow:
   - `PUBLIC_TURNSTILE_SITE_KEY`: the Turnstile site key
   - `PUBLIC_FEEDBACK_ENDPOINT`: the Worker URL,
     only needed if it isn't `https://feedback.markwiemer.com`

`FEEDBACK_FROM` in `wrangler.toml` must be an address on the Email Routing zone.
It doesn't need a mailbox: it only sends.

## Local development

Create `.dev.vars` (ignored by Git) with placeholder values:

```sh
FEEDBACK_TO=you@example.com
TURNSTILE_SECRET=1x0000000000000000000000000000000AA
```

That secret is Turnstile's published test key, which always passes.
Local runs can't deliver email,
so test the full flow against the deployed Worker.

## Spam defenses

- **Honeypot:** the form has a hidden `website` field.
  When it's filled, the Worker answers like a success but sends nothing.
- **Turnstile:** the Worker verifies each token with Cloudflare's siteverify API
  and rejects requests without a valid one.
- **Origin allowlist:** only origins in `ALLOWED_ORIGINS` may post.
- **Limits:** feedback is capped at 5000 characters and bodies at 20000.

## Debugging

The Worker logs one JSON line per request with `"scope":"[feedback]"`.
Logs never include the destination address or feedback text.
Stream them with `npx wrangler tail`.
In the browser, the site logs `[feedback]` events with `console.debug`.
