import type { SpaceDetail, SpaceSummary } from "@viq/shared";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { conversation, document, space, spaceDocument } from "../db/schema";
import type { Tx } from "../db/with-user";

type SpaceRow = typeof space.$inferSelect;

const toSummary = (s: SpaceRow, documentCount: number): SpaceSummary => ({
  id: s.id,
  name: s.name,
  instructions: s.instructions,
  documentCount,
  updatedAt: s.updatedAt.toISOString(),
});

export async function listSpaces(tx: Tx, userId: string): Promise<SpaceSummary[]> {
  const rows = await tx
    .select({ space, documents: count(spaceDocument.documentId) })
    .from(space)
    .leftJoin(spaceDocument, eq(spaceDocument.spaceId, space.id))
    .where(eq(space.userId, userId))
    .groupBy(space.id)
    .orderBy(desc(space.updatedAt));
  return rows.map((r) => toSummary(r.space, r.documents));
}

export async function getSpaceRow(tx: Tx, userId: string, spaceId: string) {
  const [row] = await tx
    .select()
    .from(space)
    .where(and(eq(space.id, spaceId), eq(space.userId, userId)));
  return row ?? null;
}

export async function getSpace(
  tx: Tx,
  userId: string,
  spaceId: string,
): Promise<SpaceDetail | null> {
  const row = await getSpaceRow(tx, userId, spaceId);
  if (!row) return null;
  const docs = await tx
    .select({ id: spaceDocument.documentId })
    .from(spaceDocument)
    .where(and(eq(spaceDocument.spaceId, spaceId), eq(spaceDocument.userId, userId)))
    .orderBy(desc(spaceDocument.addedAt));
  const chats = await tx
    .select()
    .from(conversation)
    .where(and(eq(conversation.spaceId, spaceId), eq(conversation.userId, userId)))
    .orderBy(desc(conversation.updatedAt))
    .limit(50);
  return {
    ...toSummary(row, docs.length),
    documentIds: docs.map((d) => d.id),
    conversations: chats.map((c) => ({
      id: c.id,
      title: c.title,
      scope: c.scope,
      spaceId: c.spaceId,
      updatedAt: c.updatedAt.toISOString(),
    })),
  };
}

export async function createSpace(
  tx: Tx,
  userId: string,
  values: { name: string; instructions: string },
) {
  const [row] = await tx
    .insert(space)
    .values({ userId, ...values })
    .returning();
  if (!row) throw new Error("space insert returned nothing");
  return toSummary(row, 0);
}

export async function updateSpace(
  tx: Tx,
  userId: string,
  spaceId: string,
  values: { name?: string; instructions?: string },
) {
  const rows = await tx
    .update(space)
    .set({ ...values, updatedAt: new Date() })
    .where(and(eq(space.id, spaceId), eq(space.userId, userId)))
    .returning({ id: space.id });
  return rows.length > 0;
}

/** Deleting a space deletes its chats (cascade). Its documents stay in the library. */
export async function deleteSpace(tx: Tx, userId: string, spaceId: string) {
  const rows = await tx
    .delete(space)
    .where(and(eq(space.id, spaceId), eq(space.userId, userId)))
    .returning({ id: space.id });
  return rows.length > 0;
}

/** Adds and removes library documents. Ids that aren't this user's documents are ignored. */
export async function changeSpaceDocuments(
  tx: Tx,
  userId: string,
  spaceId: string,
  add: string[],
  remove: string[],
) {
  if (add.length) {
    const owned = await tx
      .select({ id: document.id })
      .from(document)
      .where(and(eq(document.userId, userId), inArray(document.id, add)));
    if (owned.length) {
      await tx
        .insert(spaceDocument)
        .values(owned.map((d) => ({ spaceId, documentId: d.id, userId })))
        .onConflictDoNothing();
    }
  }
  if (remove.length) {
    await tx
      .delete(spaceDocument)
      .where(
        and(
          eq(spaceDocument.spaceId, spaceId),
          eq(spaceDocument.userId, userId),
          inArray(spaceDocument.documentId, remove),
        ),
      );
  }
  await tx
    .update(space)
    .set({ updatedAt: new Date() })
    .where(and(eq(space.id, spaceId), eq(space.userId, userId)));
}

export async function saveSuggestions(
  tx: Tx,
  userId: string,
  spaceId: string,
  questions: string[],
  key: string,
) {
  await tx
    .update(space)
    .set({ suggestedQuestions: questions, suggestionsKey: key })
    .where(and(eq(space.id, spaceId), eq(space.userId, userId)));
}
