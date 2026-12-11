import { createApp } from "./app";
import { closeDb } from "./db/client";
import { configured, env } from "./lib/env";
import { logger } from "./lib/logger";

const port = env.PORT ?? env.API_PORT;
const server = createApp().listen(port, () => {
  logger.info({ port, configured }, `API listening on ${env.API_URL}`);
});

async function shutdown(signal: string) {
  logger.info({ signal }, "shutting down");
  server.close(async () => {
    await closeDb();
    process.exit(0);
  });
  // Don't hang forever on open connections.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
