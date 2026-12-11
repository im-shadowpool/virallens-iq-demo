import { createApp } from "./app";
import { closeDb } from "./db/client";
import { withSystem } from "./db/with-user";
import { recoverPendingJobs } from "./jobs/runner";
import { configured, env } from "./lib/env";
import { logger } from "./lib/logger";
import { failStaleNotes } from "./repositories/notes";
import { warmEmbeddings } from "./services/ai/embeddings";

const port = env.PORT ?? env.API_PORT;
const server = createApp().listen(port, () => {
  logger.info({ port, configured }, `API listening on ${env.API_URL}`);
  if (configured.database) {
    // Notes are generated in this process; a restart interrupts any that were in flight.
    withSystem((tx) => failStaleNotes(tx, new Date()))
      .then((n) => n && logger.info({ count: n }, "marked interrupted notes as failed"))
      .catch((error: unknown) => logger.error({ err: error }, "could not clean up notes"));
  }
  if (configured.database && configured.storage) {
    warmEmbeddings();
    recoverPendingJobs().catch((error: unknown) =>
      logger.error({ err: error }, "could not re-queue unfinished documents"),
    );
  }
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
