# Admin

External services markwiemer.com depends on, and the best way to work with each.
Prefer the CLI for repeatable tasks, the website for one-time setup,
and the API only for automation.

## GitHub: hosting, CI, and Git LFS

- What: [GitHub Pages](https://docs.github.com/en/pages) serves the built site,
  [GitHub Actions](https://docs.github.com/en/actions) builds and deploys it,
  and [Git LFS](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage)
  stores images.
- Best way: **CLI** ([`gh`](https://cli.github.com/manual/)).
  - Deploy now: `npm run trigger-deploy` (runs `gh workflow run`).
  - Watch a run: `gh run watch`.
- Website: repo **Settings > Pages** for the
  [custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)
  and HTTPS; **Settings > Secrets and variables > Actions** for
  [secrets](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions).
- API: [REST API for Pages](https://docs.github.com/en/rest/pages),
  also callable as `gh api`.
- Config: [`markwiemer.com-deploy.yml`](../../.github/workflows/markwiemer.com-deploy.yml)
  (daily, or on demand), [`markwiemer.com-build.yml`](../../.github/workflows/markwiemer.com-build.yml).

## Namecheap: domain registrar and DNS

- What: registers `markwiemer.com` and points it at GitHub Pages.
- Best way: **website** ([Domain List > Manage > Advanced DNS](https://www.namecheap.com/support/knowledgebase/article.aspx/9739/2208/how-to-connect-a-domain-to-a-server-or-hosting/)).
  DNS changes are rare, so the dashboard is simplest.
- API: the [Namecheap API](https://www.namecheap.com/support/api/intro/) needs a whitelisted IPv4 address,
  and the account must [qualify](https://www.namecheap.com/support/knowledgebase/article.aspx/9739/63/api-faq/)
  (20+ domains, $50+ balance, or $50+ spent in 2 years). There's no official CLI;
  the [Terraform provider](https://www.namecheap.com/support/knowledgebase/article.aspx/10502/2208/namecheap-terraform-provider)
  is the closest thing.
- Note: a custom API domain such as `api.markwiemer.com` on Cloudflare requires
  moving DNS from Namecheap to Cloudflare (see below).

## Zitadel: accounts, login, and 2FA

Status: planned in [PR 208](https://github.com/mark-wiemer/hello-hello/pull/208), not yet live.

- What: [Zitadel Cloud](https://zitadel.com/docs) is the OIDC provider. It hosts sign-up,
  login, and MFA, and issues the JWT access tokens the API checks.
- Best way: **website** (Zitadel Console) for the one-time setup of the project, app,
  redirect URIs, and login policy. See `docs/accounts.md` in PR 208 for the exact settings.
- Infrastructure as code: the [Terraform provider](https://zitadel.com/docs/guides/manage/terraform-provider)
  if the setup ever needs to be reproducible.
- API: [Zitadel APIs](https://zitadel.com/docs/apis/introduction) (REST and gRPC),
  e.g. to script user admin.
- No CLI for Zitadel Cloud. The [`zitadel` CLI](https://zitadel.com/docs/self-hosting/manage/cli/overview)
  is only for self-hosting.
- Local dev doesn't touch Zitadel: `npm run mock-idp` serves a mock OIDC provider.

## Cloudflare: todo API (Workers and D1)

Status: planned in [PR 208](https://github.com/mark-wiemer/hello-hello/pull/208), not yet live.

- What: [Workers](https://developers.cloudflare.com/workers/) run `markwiemer-api`,
  and [D1](https://developers.cloudflare.com/d1/) stores todo tasks.
- Best way: **CLI**. [`cf`](https://developers.cloudflare.com/cf/) 1.0 has been
  Cloudflare's recommended default CLI since
  [December 8, 2026](https://developers.cloudflare.com/changelog/product/cf/).
  `markwiemer-api` still uses
  [Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/) and `wrangler.jsonc`,
  so run these from `packages/markwiemer-api`:
  - Create the database: `npx wrangler d1 create markwiemer-todo`
  - Run migrations: `npx wrangler d1 migrations apply DB --remote`
    ([D1 commands](https://developers.cloudflare.com/d1/wrangler-commands/))
  - Read live logs: `npx wrangler tail`
  - Normal deploys run in the "markwiemer-api - Deploy" GitHub Actions workflow.
- Website: the [Cloudflare dashboard](https://dash.cloudflare.com/) to create the account
  and [API tokens](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)
  (Workers Scripts: Edit, D1: Edit).
- API: the [Cloudflare API](https://developers.cloudflare.com/api/), only if Wrangler can't do it.
- Moving to `cf`: `cf dev` and `cf deploy` need `cloudflare.config.ts` in place of `wrangler.jsonc`.
  Preview the change with `cf migrate --dry-run`, then run `cf migrate`
  ([guide](https://developers.cloudflare.com/cf/wrangler/migrate/),
  [command map](https://developers.cloudflare.com/cf/wrangler/reference/)).
  The deploy workflow must switch at the same time.
