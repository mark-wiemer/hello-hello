/** @file Where the current deployment came from, for the footnote in the site menu. */

/** Variables GitHub Actions sets for every build. Other builds have none of them. */
type GitHubEnv = Partial<
  Record<"GITHUB_REPOSITORY" | "GITHUB_RUN_ID" | "GITHUB_SERVER_URL" | "GITHUB_SHA", string>
>;

/** Links to the GitHub Actions run and commit behind this build, or null for a local build */
export function deployInfo(env: GitHubEnv) {
  const { GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SERVER_URL, GITHUB_SHA } = env;
  if (!GITHUB_REPOSITORY || !GITHUB_RUN_ID || !GITHUB_SERVER_URL || !GITHUB_SHA) return null;
  const repoUrl = `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}`;
  return {
    commitUrl: `${repoUrl}/commit/${GITHUB_SHA}`,
    runUrl: `${repoUrl}/actions/runs/${GITHUB_RUN_ID}`,
    shortCommit: GITHUB_SHA.slice(0, 7),
  };
}

/** When this build started, which is about a minute before it goes live. The same on every page. */
export const BUILT_AT = new Date().toISOString();
