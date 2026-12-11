import type { LanguageCode, NoteContent, NoteDetail, NoteKind, NoteSummary } from "@viq/shared";
import { and, asc, desc, eq, lt } from "drizzle-orm";
import { chunk, document, documentVersion, note } from "../db/schema";
import type { Tx } from "../db/with-user";

const columns = {
  id: note.id,
  documentId: note.documentId,
  documentTitle: document.title,
  versionId: note.versionId,
  currentVersionId: document.currentVersionId,
  versionNo: documentVersion.versionNo,
  kind: note.kind,
  language: note.language,
  title: note.title,
  status: note.status,
  error: note.error,
  createdAt: note.createdAt,
  content: note.content,
};

type Row = {
  id: string;
  documentId: string;
  documentTitle: string;
  versionId: string | null;
  currentVersionId: string | null;
  versionNo: number | null;
  kind: NoteKind;
  language: LanguageCode;
  title: string;
  status: NoteSummary["status"];
  error: string | null;
  createdAt: Date;
  content: NoteContent | null;
};

const toSummary = ({ content: _c, versionId, currentVersionId, ...r }: Row): NoteSummary => ({
  ...r,
  outdated: versionId !== null && currentVersionId !== versionId,
  createdAt: r.createdAt.toISOString(),
});

function select(tx: Tx) {
  return tx
    .select(columns)
    .from(note)
    .innerJoin(document, eq(document.id, note.documentId))
    .leftJoin(documentVersion, eq(documentVersion.id, note.versionId));
}

export async function listNotes(tx: Tx, userId: string, documentId?: string) {
  const rows = await select(tx)
    .where(
      and(
        eq(note.userId, userId),
        eq(document.userId, userId),
        documentId ? eq(note.documentId, documentId) : undefined,
      ),
    )
    .orderBy(desc(note.createdAt))
    .limit(200);
  return rows.map(toSummary);
}

export async function getNote(tx: Tx, userId: string, id: string): Promise<NoteDetail | null> {
  const [row] = await select(tx).where(and(eq(note.id, id), eq(note.userId, userId)));
  if (!row) return null;
  return { ...toSummary(row), content: row.status === "ready" ? row.content : null };
}

export async function createNote(
  tx: Tx,
  userId: string,
  values: {
    documentId: string;
    versionId: string;
    kind: NoteKind;
    language: LanguageCode;
    title: string;
  },
) {
  const [row] = await tx
    .insert(note)
    .values({ ...values, userId })
    .returning({ id: note.id });
  if (!row) throw new Error("note insert returned nothing");
  return row.id;
}

export async function finishNote(
  tx: Tx,
  userId: string,
  id: string,
  result: { content: NoteContent } | { error: string },
) {
  await tx
    .update(note)
    .set(
      "content" in result
        ? { status: "ready", content: result.content, error: null }
        : { status: "failed", error: result.error },
    )
    .where(and(eq(note.id, id), eq(note.userId, userId)));
}

export async function deleteNote(tx: Tx, userId: string, id: string) {
  const rows = await tx
    .delete(note)
    .where(and(eq(note.id, id), eq(note.userId, userId)))
    .returning({ id: note.id });
  return rows.length > 0;
}

export async function countGenerating(tx: Tx, userId: string) {
  const rows = await tx
    .select({ id: note.id })
    .from(note)
    .where(and(eq(note.userId, userId), eq(note.status, "generating")));
  return rows.length;
}

/** The current version's passages in reading order, for note generation. */
export async function versionChunks(tx: Tx, userId: string, versionId: string) {
  return tx
    .select({
      heading: chunk.heading,
      content: chunk.content,
      pageStart: chunk.pageStart,
      pageEnd: chunk.pageEnd,
    })
    .from(chunk)
    .where(and(eq(chunk.versionId, versionId), eq(chunk.userId, userId)))
    .orderBy(asc(chunk.ordinal));
}

/** Boot-time cleanup (system context): notes left "generating" by a restart become failed. */
export async function failStaleNotes(tx: Tx, olderThan: Date) {
  const rows = await tx
    .update(note)
    .set({ status: "failed", error: "Interrupted. Please try again." })
    .where(and(eq(note.status, "generating"), lt(note.updatedAt, olderThan)))
    .returning({ id: note.id });
  return rows.length;
}
