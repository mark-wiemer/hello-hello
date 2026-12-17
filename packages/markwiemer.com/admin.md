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
