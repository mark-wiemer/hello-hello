# Hello GitHub REST API

[GitHub REST API docs](https://docs.github.com/en/rest?apiVersion=2022-11-28) works via `curl` or `gh api`

- [Octokit core.js](https://github.com/octokit/core.js) is the official JS client for the REST API
  ```sh
  pnpm add @octokit/core
  ```

## Branch protection

- [REST API endpoints for protected branches](https://docs.github.com/en/rest/branches/branch-protection?apiVersion=2022-11-28)

Only available via REST. See `index.js` for a detailed example.

```js
const response = await octokit.request(
  `GET /repos/${owner}/${repo}/branches/${branch}/protection`,
  {
    owner: owner,
    repo: repo,
    branch: branch,
    headers: {
      "X-GitHub-Api-Version": "2022-11-28",
    },
  },
);
```

## Repositories - List repository activities

Even after force pushing a branch, you can view the old tip of that branch for later reference, among other things.

- [REST API endpoints for repositories](https://docs.github.com/en/rest/repos/repos?apiVersion=2026-03-10#list-repository-activities)
