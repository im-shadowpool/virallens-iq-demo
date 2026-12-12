import type {
  DocumentDetail,
  DocumentSummary,
  UpdateDocumentInput,
  VersionSummary,
} from "@viq/shared";
import { and, asc, count, desc, eq, inArray, max, sql } from "drizzle-orm";
import { citation, document, documentVersion, message, space, spaceDocument } from "../db/schema";
import type { Tx } from "../db/with-user";
import { assertQuota } from "./storage";

type VersionRow = typeof documentVersion.$inferSelect;
type DocumentRow = typeof document.$inferSelect;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

export function toVersionSummary(v: VersionRow): VersionSummary {
  return {
    id: v.id,
    versionNo: v.versionNo,
    filename: v.filename,
    mimeType: v.mimeType,
    sizeBytes: v.sizeBytes,
    status: v.status,
    progress: v.progress,
    error: v.error,
    pageCount: v.pageCount,
    ocrPages: v.ocrPages,
    notice: v.notice,
    createdAt: v.createdAt.toISOString(),
    readyAt: iso(v.readyAt),
    supersededAt: iso(v.supersededAt),
  };
}

function toSummary(
  doc: DocumentRow,
  versions: VersionRow[],
  spaceIds: string[],
): DocumentSummary | null {
  const sorted = [...versions].sort((a, b) => b.versionNo - a.versionNo);
  const latest = sorted[0];
  if (!latest) return null;
  const current = sorted.find((v) => v.id === doc.currentVersionId) ?? null;
  return {
    id: doc.id,
    title: doc.title,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    current: current ? toVersionSummary(current) : null,
    latest: toVersionSummary(latest),
    versionCount: versions.length,
    documentType: current?.brief?.documentType ?? null,
    sourceUrl: doc.sourceUrl,
    starred: doc.starredAt !== null,
    spaceIds,
  };
}

/** documentId -> the spaces it is filed in. */
async function spacesByDocument(tx: Tx, userId: string, documentIds: string[]) {
  const rows = await tx
    .select({ documentId: spaceDocument.documentId, spaceId: spaceDocument.spaceId })
    .from(spaceDocument)
    .where(and(eq(spaceDocument.userId, userId), inArray(spaceDocument.documentId, documentIds)));
  const map = new Map<string, string[]>();
  for (const r of rows) map.set(r.documentId, [...(map.get(r.documentId) ?? []), r.spaceId]);
  return map;
}

export async function listDocuments(tx: Tx, userId: string): Promise<DocumentSummary[]> {
  const docs = await tx
    .select()
    .from(document)
    .where(eq(document.userId, userId))
    .orderBy(desc(document.updatedAt));
  if (docs.length === 0) return [];
  const versions = await tx
    .select()
    .from(documentVersion)
    .where(
      and(
        eq(documentVersion.userId, userId),
        inArray(
          documentVersion.documentId,
          docs.map((d) => d.id),
        ),
      ),
    );
  const filed = await spacesByDocument(
    tx,
    userId,
    docs.map((d) => d.id),
  );
  return docs
    .map((d) =>
      toSummary(
        d,
        versions.filter((v) => v.documentId === d.id),
        filed.get(d.id) ?? [],
      ),
    )
    .filter((d): d is DocumentSummary => d !== null);
}

export async function getDocument(
  tx: Tx,
  userId: string,
  id: string,
): Promise<DocumentDetail | null> {
  const [doc] = await tx
    .select()
    .from(document)
    .where(and(eq(document.id, id), eq(document.userId, userId)));
  if (!doc) return null;
  const versions = await tx
    .select()
    .from(documentVersion)
    .where(and(eq(documentVersion.documentId, id), eq(documentVersion.userId, userId)))
    .orderBy(desc(documentVersion.versionNo));
  const filed = await spacesByDocument(tx, userId, [id]);
  const summary = toSummary(doc, versions, filed.get(id) ?? []);
  if (!summary) return null;
  const current = versions.find((v) => v.id === doc.currentVersionId);
  return { ...summary, versions: versions.map(toVersionSummary), brief: current?.brief ?? null };
}

export async function countDocuments(tx: Tx, userId: string) {
  const [row] = await tx.select({ n: count() }).from(document).where(eq(document.userId, userId));
  return row?.n ?? 0;
}

/** Finds a document whose current or latest version has exactly these bytes. */
export async function findBySha(tx: Tx, userId: string, sha256: string) {
  const [row] = await tx
    .select({ documentId: documentVersion.documentId, title: document.title })
    .from(documentVersion)
    .innerJoin(document, eq(document.id, documentVersion.documentId))
    .where(
      and(
        eq(documentVersion.userId, userId),
        eq(document.userId, userId),
        eq(documentVersion.sha256, sha256),
      ),
    )
    .limit(1);
  return row ?? null;
}

type NewVersion = {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  storageKey: string;
};

export async function createDocumentWithVersion(
  tx: Tx,
  userId: string,
  input: { documentId: string; title: string; version: NewVersion; sourceUrl?: string },
) {
  await assertQuota(tx, userId, input.version.sizeBytes);
  await tx.insert(document).values({
    id: input.documentId,
    userId,
    title: input.title,
    sourceUrl: input.sourceUrl ?? null,
  });
  await tx.insert(documentVersion).values({
    ...input.version,
    documentId: input.documentId,
    userId,
    versionNo: 1,
  });
}

/** Adds the next version number under a row lock so two uploads can't both become v2. */
export async function createVersion(
  tx: Tx,
  userId: string,
  documentId: string,
  version: NewVersion,
) {
  const [doc] = await tx
    .select({ id: document.id })
    .from(document)
    .where(and(eq(document.id, documentId), eq(document.userId, userId)))
    .for("update");
  if (!doc) return null;
  await assertQuota(tx, userId, version.sizeBytes);
  const [row] = await tx
    .select({ n: max(documentVersion.versionNo) })
    .from(documentVersion)
    .where(and(eq(documentVersion.documentId, documentId), eq(documentVersion.userId, userId)));
  const versionNo = (row?.n ?? 0) + 1;
  await tx.insert(documentVersion).values({ ...version, documentId, userId, versionNo });
  await tx
    .update(document)
    .set({ updatedAt: new Date() })
    .where(and(eq(document.id, documentId), eq(document.userId, userId)));
  return versionNo;
}

export async function getVersion(tx: Tx, userId: string, documentId: string, versionId: string) {
  const [v] = await tx
    .select()
    .from(documentVersion)
    .where(
      and(
        eq(documentVersion.id, versionId),
        eq(documentVersion.documentId, documentId),
        eq(documentVersion.userId, userId),
      ),
    );
  return v ?? null;
}

export async function resetVersionForRetry(tx: Tx, userId: string, versionId: string) {
  await tx
    .update(documentVersion)
    .set({ status: "queued", progress: 0, error: null })
    .where(and(eq(documentVersion.id, versionId), eq(documentVersion.userId, userId)));
}

export async function storageKeysFor(tx: Tx, userId: string, documentId: string) {
  const rows = await tx
    .select({ key: documentVersion.storageKey })
    .from(documentVersion)
    .where(and(eq(documentVersion.documentId, documentId), eq(documentVersion.userId, userId)))
    .orderBy(asc(documentVersion.versionNo));
  return rows.map((r) => r.key);
}

/**
 * Removes every trace from the database: quotes in past answers are wiped (the citation row
 * stays so the answer still shows "source deleted"), then the document row goes and takes its
 * versions and chunks with it (ON DELETE CASCADE).
 */
export const DELETED_ANSWER_TEXT =
  "This answer quoted a document that has since been deleted, so its text was removed.";

export async function deleteDocumentRows(tx: Tx, userId: string, documentId: string) {
  // Answers built from this document repeat its facts, so their text goes too.
  const citing = tx
    .select({ id: citation.messageId })
    .from(citation)
    .where(and(eq(citation.documentId, documentId), eq(citation.userId, userId)));
  await tx
    .update(message)
    .set({ content: DELETED_ANSWER_TEXT, followUps: null, visual: null, research: null })
    .where(and(eq(message.userId, userId), inArray(message.id, citing)));
  // Follow-up questions and visuals can echo any passage the writer saw, cited or not.
  await tx
    .update(message)
    .set({ followUps: null, visual: null })
    .where(
      and(
        eq(message.userId, userId),
        sql`${message.trace} -> 'contextDocumentIds' ? ${documentId}`,
      ),
    );
  // Space starter questions are generated from document briefs, so drop any that could echo it.
  await tx
    .update(space)
    .set({ suggestedQuestions: null, suggestionsKey: null })
    .where(
      and(
        eq(space.userId, userId),
        inArray(
          space.id,
          tx
            .select({ id: spaceDocument.spaceId })
            .from(spaceDocument)
            .where(and(eq(spaceDocument.documentId, documentId), eq(spaceDocument.userId, userId))),
        ),
      ),
    );
  // Unlink citations ourselves: left to the cascades, Postgres updates document_id while
  // version_id still points at a version deleted in the same statement, and the FK check fails.
  await tx
    .update(citation)
    .set({
      quote: null,
      page: null,
      pageEnd: null,
      documentId: null,
      versionId: null,
      chunkId: null,
    })
    .where(and(eq(citation.documentId, documentId), eq(citation.userId, userId)));
  const deleted = await tx
    .delete(document)
    .where(and(eq(document.id, documentId), eq(document.userId, userId)))
    .returning({ id: document.id });
  return deleted.length > 0;
}

export async function updateDocument(
  tx: Tx,
  userId: string,
  documentId: string,
  patch: UpdateDocumentInput,
) {
  const rows = await tx
    .update(document)
    .set({
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.starred !== undefined ? { starredAt: patch.starred ? new Date() : null } : {}),
      // Starring isn't an edit: keep the file's place in "newest first".
      ...(patch.title === undefined ? { updatedAt: sql`${document.updatedAt}` } : {}),
    })
    .where(and(eq(document.id, documentId), eq(document.userId, userId)))
    .returning({ id: document.id });
  return rows.length > 0;
}
