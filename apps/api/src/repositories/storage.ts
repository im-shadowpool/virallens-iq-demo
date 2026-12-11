import { isImageMime, STORAGE_QUOTA_BYTES, type StorageKind, type StorageUsage } from "@viq/shared";
import { and, eq, sql } from "drizzle-orm";
import { document, documentVersion } from "../db/schema";
import type { Tx } from "../db/with-user";

/** Every stored file counts, replaced versions included (they stay openable for history). */
export async function usedBytes(tx: Tx, userId: string): Promise<number> {
  const [row] = await tx
    .select({ n: sql<string>`coalesce(sum(${documentVersion.sizeBytes}), 0)` })
    .from(documentVersion)
    .where(eq(documentVersion.userId, userId));
  return Number(row?.n ?? 0);
}

/**
 * Serialises quota checks for one user inside the current transaction, so two uploads at the
 * same moment can't both squeeze under the limit. Released when the transaction ends.
 */
export async function lockQuota(tx: Tx, userId: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`quota:${userId}`}, 0))`);
}

function kindOf(mime: string, fromWeb: boolean, superseded: boolean): StorageKind {
  if (superseded) return "older";
  if (fromWeb) return "web";
  if (mime === "application/pdf") return "pdf";
  if (mime.includes("wordprocessingml")) return "word";
  if (isImageMime(mime)) return "image";
  return "text";
}

export async function storageUsage(tx: Tx, userId: string): Promise<StorageUsage> {
  const rows = await tx
    .select({
      documentId: documentVersion.documentId,
      title: document.title,
      sourceUrl: document.sourceUrl,
      mimeType: documentVersion.mimeType,
      sizeBytes: documentVersion.sizeBytes,
      supersededAt: documentVersion.supersededAt,
      versionNo: documentVersion.versionNo,
    })
    .from(documentVersion)
    .innerJoin(document, eq(document.id, documentVersion.documentId))
    .where(and(eq(documentVersion.userId, userId), eq(document.userId, userId)));

  const byKind = new Map<StorageKind, { bytes: number; files: number }>();
  const byDoc = new Map<string, StorageUsage["largest"][number] & { latestNo: number }>();
  let used = 0;
  for (const r of rows) {
    used += r.sizeBytes;
    const kind = kindOf(r.mimeType, Boolean(r.sourceUrl), r.supersededAt !== null);
    const k = byKind.get(kind) ?? { bytes: 0, files: 0 };
    byKind.set(kind, { bytes: k.bytes + r.sizeBytes, files: k.files + 1 });
    const d = byDoc.get(r.documentId);
    if (d) {
      d.bytes += r.sizeBytes;
      d.versions += 1;
      if (r.versionNo > d.latestNo) {
        d.latestNo = r.versionNo;
        d.mimeType = r.mimeType;
      }
    } else {
      byDoc.set(r.documentId, {
        documentId: r.documentId,
        title: r.title,
        mimeType: r.mimeType,
        bytes: r.sizeBytes,
        versions: 1,
        sourceUrl: r.sourceUrl,
        latestNo: r.versionNo,
      });
    }
  }
  return {
    usedBytes: used,
    quotaBytes: STORAGE_QUOTA_BYTES,
    documentCount: byDoc.size,
    fileCount: rows.length,
    byKind: [...byKind].map(([kind, v]) => ({ kind, ...v })).sort((a, b) => b.bytes - a.bytes),
    largest: [...byDoc.values()]
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 8)
      .map(({ latestNo: _n, ...d }) => d),
  };
}

export const QUOTA_MESSAGE =
  "This would go over your 5 GB of storage. Delete documents you no longer need to free up space.";

/** Thrown inside a transaction when a new file would take the user past their quota. */
export class QuotaExceededError extends Error {
  constructor() {
    super(QUOTA_MESSAGE);
    this.name = "QuotaExceededError";
  }
}

/** Locks the user's quota for this transaction and checks that `addBytes` more still fits. */
export async function assertQuota(tx: Tx, userId: string, addBytes: number) {
  await lockQuota(tx, userId);
  if ((await usedBytes(tx, userId)) + addBytes > STORAGE_QUOTA_BYTES)
    throw new QuotaExceededError();
}
