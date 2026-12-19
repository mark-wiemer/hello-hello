import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { createTokenVerifier, getRemoteKeys, type TokenVerifier } from "./auth";
import { D1TaskRepository } from "./d1-repository";
import type { Env } from "./env";
import type { TaskRepository, UserKey } from "./repository";
import { limits, parseSyncRequest } from "./sync-request";

export interface AppDeps {
  repository: (env: Env) => TaskRepository;
  verifier: (env: Env) => TokenVerifier;
}

const defaultDeps: AppDeps = {
  repository: (env) => new D1TaskRepository(env.DB),
  verifier: (env) =>
    createTokenVerifier({
      issuer: env.OIDC_ISSUER,
      audience: env.OIDC_AUDIENCE,
      keys: getRemoteKeys(env.OIDC_JWKS_URL),
    }),
};

type AppEnv = { Bindings: Env; Variables: { user: UserKey } };

export function createApp(deps: AppDeps = defaultDeps) {
  const app = new Hono<AppEnv>();

  app.get("/health", (c) => c.json({ ok: true }));

  app.use("/v1/*", (c, next) => {
    const allowed = c.env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim());
    return cors({
      origin: (origin) => (allowed.includes(origin) ? origin : null),
      allowMethods: ["GET", "POST", "OPTIONS"],
      allowHeaders: ["Authorization", "Content-Type"],
      maxAge: 600,
    })(c, next);
  });

  app.use("/v1/*", async (c, next) => {
    const user = await deps.verifier(c.env)(c.req.header("Authorization"));
    if (!user) {
      c.header("WWW-Authenticate", "Bearer");
      return c.json({ error: "Log in again." }, 401);
    }
    const { success } = await c.env.RATE_LIMITER.limit({ key: `${user.iss}|${user.sub}` });
    if (!success) return c.json({ error: "Too many requests. Try again in a minute." }, 429);
    c.set("user", user);
    await next();
  });

  app.post(
    "/v1/sync",
    bodyLimit({
      maxSize: limits.maxBodyBytes,
      onError: (c) => c.json({ error: "Request body is too large." }, 413),
    }),
    async (c) => {
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: "Body must be valid JSON." }, 400);
      }
      const parsed = parseSyncRequest(body);
      if (!parsed.ok) return c.json({ error: parsed.error }, 400);

      const user = c.get("user");
      const repository = deps.repository(c.env);
      const { cursor, changes } = parsed.value;
      const liveChanges = changes.filter((change) => !change.deleted).length;
      if (
        liveChanges > 0 &&
        (await repository.countTasks(user)) + liveChanges > limits.maxTasksPerUser
      ) {
        return c.json({ error: `Keep at most ${limits.maxTasksPerUser} tasks.` }, 422);
      }

      await repository.applyChanges(user, changes);
      return c.json(await repository.changesSince(user, cursor));
    },
  );

  // Everything stored about the user, for the site's "Download my data" button.
  // Add any new user data here, see AGENTS.md.
  app.get("/v1/export", async (c) => {
    const user = c.get("user");
    const { changes } = await deps.repository(c.env).changesSince(user, 0);
    return c.json({
      format: "markwiemer.account",
      version: 1,
      exportedAt: new Date().toISOString(),
      account: { issuer: user.iss, subject: user.sub },
      todo: { tasks: changes.flatMap((change) => (change.task ? [change.task] : [])) },
    });
  });

  return app;
}

export default createApp();
