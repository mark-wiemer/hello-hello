/** @file Tests for what the site menu says about the current deployment. */
import { expect, it } from "vitest";

import { deployInfo } from "./deploy-info";

it("links to the GitHub Actions run and the commit", () => {
  const info = deployInfo({
    GITHUB_REPOSITORY: "mark-wiemer/hello-hello",
    GITHUB_RUN_ID: "53199287546",
    GITHUB_SERVER_URL: "https://github.com",
    GITHUB_SHA: "8e922dcce3b6281414516ef360f1686c4eba71e1",
  });
  expect(info).toEqual({
    commitUrl:
      "https://github.com/mark-wiemer/hello-hello/commit/8e922dcce3b6281414516ef360f1686c4eba71e1",
    runUrl: "https://github.com/mark-wiemer/hello-hello/actions/runs/53199287546",
    shortCommit: "8e922dc",
  });
});

it("is null for builds outside GitHub Actions", () => {
  expect(deployInfo({})).toBeNull();
});
