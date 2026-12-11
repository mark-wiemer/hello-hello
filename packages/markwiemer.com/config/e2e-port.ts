/**
 * Picks the port the e2e preview server listens on,
 * so parallel sessions don't fight over one fixed port.
 */
import { createServer } from "node:net";

/** Asks the OS for an unused TCP port on localhost. */
export function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (address === null || typeof address === "string") {
        server.close();
        reject(new Error(`Unexpected server address: ${String(address)}`));
        return;
      }
      server.close(() => resolve(address.port));
    });
  });
}

/**
 * Returns `E2E_PORT` from `env` when it's set,
 * and otherwise a port from `findPort`.
 */
export async function resolveE2ePort(
  env: Record<string, string | undefined>,
  findPort: () => Promise<number>,
): Promise<number> {
  return env.E2E_PORT ? Number(env.E2E_PORT) : findPort();
}
