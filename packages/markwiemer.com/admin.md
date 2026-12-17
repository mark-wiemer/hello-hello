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
