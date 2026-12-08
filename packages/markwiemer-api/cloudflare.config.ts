import { bindings, defineConfig } from "cf/config";

// Config for the cf CLI, https://developers.cloudflare.com/cf/
// Production is the default. `--mode dev` uses local D1 and the mock IdP from markwiemer.com.
// D1 migrations live in ./migrations, the `cf d1 migrations apply` default.
// TODO: fill in the REPLACE-ME values after Zitadel and D1 setup, see readme.md

export default defineConfig((ctx) => {
  switch (ctx.mode) {
    case "dev": {
      return {
        worker: {
          name: "markwiemer-api-dev",
          compatibilityDate: "2026-12-01",
          entrypoint: "src/index.ts",
          observability: {
            enabled: true,
          },
          env: {
            OIDC_ISSUER: bindings.text("http://localhost:8911"),
            OIDC_JWKS_URL: bindings.text("http://localhost:8911/jwks"),
            OIDC_AUDIENCE: bindings.text("mock-project"),
            ALLOWED_ORIGINS: bindings.text("http://localhost:4321,http://localhost:8912"),
            DB: bindings.d1({
              name: "markwiemer-todo-dev",
              // Local only, never created on Cloudflare
              id: "b126626f-ed2c-4344-8e5e-0cedbb3cd495",
            }),
            RATE_LIMITER: bindings.rateLimit({
              namespace: "1001",
              simple: {
                limit: 30,
                period: 60,
              },
            }),
          },
        },
      };
    }
    default: {
      return {
        worker: {
          name: "markwiemer-api",
          compatibilityDate: "2026-12-01",
          entrypoint: "src/index.ts",
          observability: {
            enabled: true,
          },
          env: {
            OIDC_ISSUER: bindings.text("https://REPLACE-ME.zitadel.cloud"),
            OIDC_JWKS_URL: bindings.text("https://REPLACE-ME.zitadel.cloud/oauth/v2/keys"),
            OIDC_AUDIENCE: bindings.text("REPLACE-ME-zitadel-project-id"),
            ALLOWED_ORIGINS: bindings.text("https://markwiemer.com"),
            DB: bindings.d1({
              name: "markwiemer-todo",
              id: "00000000-0000-0000-0000-000000000000",
            }),
            RATE_LIMITER: bindings.rateLimit({
              namespace: "1001",
              simple: {
                limit: 30,
                period: 60,
              },
            }),
          },
        },
      };
    }
  }
});
