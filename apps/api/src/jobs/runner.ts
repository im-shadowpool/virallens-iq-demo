import { PROCESSING_STATUSES } from "@viq/shared";
import { inArray } from "drizzle-orm";
import { documentVersion } from "../db/schema";
import { withSystem } from "../db/with-user";
import { processVersion } from "../ingest/pipeline";
import { logger } from "../lib/logger";

/**
 * A tiny in-process job queue. One job at a time keeps memory flat on a 512 MB host
 * (the embedding model is the big tenant). Jobs live in the database as version statuses,
 * so a restart re-queues anything unfinished (see recoverPendingJobs).
 *
 * Why not a real queue (pg-boss, BullMQ)? Polling would keep the serverless database awake
 * around the clock, and Redis is another service to run. One process is the whole app here.
 */
type Job = { userId: string; versionId: string };

const queue: Job[] = [];
const queued = new Set<string>();
let running = false;

export function enqueueVersion(job: Job) {
  if (queued.has(job.versionId)) return;
  queued.add(job.versionId);
  queue.push(job);
  void drain();
}

async function drain() {
  if (running) return;
  running = true;
  try {
    for (let job = queue.shift(); job; job = queue.shift()) {
      try {
        await processVersion(job.userId, job.versionId);
      } catch (error) {
        logger.error(
          { versionId: job.versionId, err: { name: (error as Error).name } },
          "job crashed",
        );
      } finally {
        queued.delete(job.versionId);
      }
    }
  } finally {
    running = false;
  }
}

export function queueDepth() {
  return queue.length + (running ? 1 : 0);
}

export async function recoverPendingJobs() {
  const pending = await withSystem((tx) =>
    tx
      .select({ id: documentVersion.id, userId: documentVersion.userId })
      .from(documentVersion)
      .where(inArray(documentVersion.status, [...PROCESSING_STATUSES])),
  );
  for (const v of pending) enqueueVersion({ userId: v.userId, versionId: v.id });
  if (pending.length) logger.info({ count: pending.length }, "re-queued unfinished documents");
}
