import {
  type CitationView,
  type ConversationScope,
  type ConversationSummary,
  isAskableFollowUp,
  type MessageSteps,
  type MessageView,
  type SourcePassage,
  type SourceRef,
  type UpdateConversationInput,
  type WebResearch,
} from "@viq/shared";
import { and, asc, desc, eq, inArray, isNotNull, isNull, lt, ne, or, sql } from "drizzle-orm";
import {
  chunk,
  citation,
  conversation,
  document,
  documentVersion,
  message,
  spaceDocument,
} from "../db/schema";
import type { Tx } from "../db/with-user";

type ConversationRow = typeof conversation.$inferSelect;

const toSummary = (c: ConversationRow): ConversationSummary => ({
  id: c.id,
  title: c.title,
  scope: c.scope,
  spaceId: c.spaceId,
  pinned: c.pinnedAt !== null,
  archived: c.archivedAt !== null,
  updatedAt: c.updatedAt.toISOString(),
});

export { toSummary as toConversationSummary };

export async function createConversation(
  tx: Tx,
  userId: string,
  scope: ConversationScope,
  spaceId: string | null = null,
) {
  const [row] = await tx.insert(conversation).values({ userId, scope, spaceId }).returning();
  if (!row) throw new Error("conversation insert returned nothing");
  return toSummary(row);
}

/** The sidebar list (not archived), or the archive. Pinned first, then most recent. */
export async function listConversations(tx: Tx, userId: string, { archived = false } = {}) {
  const rows = await tx
    .select()
    .from(conversation)
    .where(
      and(
        eq(conversation.userId, userId),
        archived ? isNotNull(conversation.archivedAt) : isNull(conversation.archivedAt),
      ),
    )
    .orderBy(sql`${conversation.pinnedAt} desc nulls last`, desc(conversation.updatedAt))
    .limit(archived ? 200 : 100);
  return rows.map(toSummary);
}

/**
 * Rename, pin or archive. Archiving unpins (an archived chat isn't in the sidebar to be pinned).
 * Doesn't touch updatedAt, so pinning an old chat doesn't make it look recent.
 */
export async function updateConversation(
  tx: Tx,
  userId: string,
  id: string,
  patch: UpdateConversationInput,
) {
  const now = new Date();
  const set: Partial<typeof conversation.$inferInsert> = {};
  if (patch.title !== undefined) set.title = patch.title;
  if (patch.pinned !== undefined) set.pinnedAt = patch.pinned ? now : null;
  if (patch.archived !== undefined) {
    set.archivedAt = patch.archived ? now : null;
    if (patch.archived) set.pinnedAt = null;
  }
  const [row] = await tx
    .update(conversation)
    .set({ ...set, updatedAt: sql`${conversation.updatedAt}` })
    .where(and(eq(conversation.id, id), eq(conversation.userId, userId)))
    .returning();
  return row ? toSummary(row) : null;
}

export async function getConversation(tx: Tx, userId: string, id: string) {
  const [row] = await tx
    .select()
    .from(conversation)
    .where(and(eq(conversation.id, id), eq(conversation.userId, userId)));
  return row ? toSummary(row) : null;
}

export async function deleteConversation(tx: Tx, userId: string, id: string) {
  const rows = await tx
    .delete(conversation)
    .where(and(eq(conversation.id, id), eq(conversation.userId, userId)))
    .returning({ id: conversation.id });
  return rows.length > 0;
}

export async function deleteAllConversations(tx: Tx, userId: string) {
  const rows = await tx
    .delete(conversation)
    .where(eq(conversation.userId, userId))
    .returning({ id: conversation.id });
  return rows.length;
}

export async function touchConversation(tx: Tx, userId: string, id: string, title?: string) {
  await tx
    .update(conversation)
    .set({ updatedAt: new Date(), ...(title ? { title } : {}) })
    .where(and(eq(conversation.id, id), eq(conversation.userId, userId)));
}

/** Which of these document ids still exist for this user (scopes outlive deletions). */
export async function existingDocumentIds(tx: Tx, userId: string, ids: string[]) {
  if (!ids.length) return [];
  const rows = await tx
    .select({ id: document.id })
    .from(document)
    .where(and(eq(document.userId, userId), inArray(document.id, ids)));
  return rows.map((r) => r.id);
}

/** The documents in a space (the space must belong to this user: RLS and the filter both check). */
export async function spaceDocumentIds(tx: Tx, userId: string, spaceId: string) {
  const rows = await tx
    .select({ id: spaceDocument.documentId })
    .from(spaceDocument)
    .where(and(eq(spaceDocument.spaceId, spaceId), eq(spaceDocument.userId, userId)));
  return rows.map((r) => r.id);
}

export async function countSearchableDocuments(tx: Tx, userId: string) {
  const rows = await tx
    .select({ id: document.id })
    .from(document)
    .where(and(eq(document.userId, userId), isNotNull(document.currentVersionId)))
    .limit(1);
  return rows.length;
}

/** The last few answered turns, oldest first, for resolving follow-up questions. */
export async function recentTurns(tx: Tx, userId: string, conversationId: string, limit = 4) {
  const rows = await tx
    .select({ role: message.role, content: message.content })
    .from(message)
    .where(
      and(
        eq(message.conversationId, conversationId),
        eq(message.userId, userId),
        // skip failed turns; user messages have no outcome
        or(isNull(message.outcome), ne(message.outcome, "error")),
      ),
    )
    .orderBy(desc(message.createdAt))
    .limit(limit);
  return rows.reverse();
}

export async function countMessages(tx: Tx, userId: string, conversationId: string) {
  const rows = await tx
    .select({ id: message.id })
    .from(message)
    .where(and(eq(message.conversationId, conversationId), eq(message.userId, userId)))
    .limit(1);
  return rows.length;
}

export async function insertMessage(
  tx: Tx,
  userId: string,
  values: Pick<
    typeof message.$inferInsert,
    | "conversationId"
    | "role"
    | "content"
    | "outcome"
    | "trace"
    | "followUps"
    | "visual"
    | "research"
    | "mode"
  >,
) {
  const [row] = await tx
    .insert(message)
    .values({ ...values, userId })
    .returning({ id: message.id, createdAt: message.createdAt });
  if (!row) throw new Error("message insert returned nothing");
  return row;
}

/**
 * An assistant message, the question it replied to and the turns before that question (for
 * resolving a follow-up). Null when the message isn't in this user's conversation.
 */
export async function messageWithQuestion(
  tx: Tx,
  userId: string,
  conversationId: string,
  messageId: string,
) {
  const [target] = await tx
    .select({
      role: message.role,
      outcome: message.outcome,
      research: message.research,
      createdAt: message.createdAt,
    })
    .from(message)
    .where(
      and(
        eq(message.id, messageId),
        eq(message.conversationId, conversationId),
        eq(message.userId, userId),
      ),
    );
  if (target?.role !== "assistant") return null;
  const before = await tx
    .select({ role: message.role, content: message.content })
    .from(message)
    .where(
      and(
        eq(message.conversationId, conversationId),
        eq(message.userId, userId),
        lt(message.createdAt, target.createdAt),
        or(isNull(message.outcome), ne(message.outcome, "error")),
      ),
    )
    .orderBy(desc(message.createdAt))
    .limit(5);
  const [asked, ...earlier] = before;
  return {
    outcome: target.outcome,
    hasResearch: target.research !== null,
    question: asked?.role === "user" ? asked.content : null,
    history: earlier.reverse(),
  };
}

/** Adds the web part to an answer and marks it as a research answer. */
export async function attachResearch(
  tx: Tx,
  userId: string,
  messageId: string,
  research: WebResearch,
) {
  await tx
    .update(message)
    .set({ research, mode: "research" })
    .where(and(eq(message.id, messageId), eq(message.userId, userId)));
}

export async function insertCitations(
  tx: Tx,
  userId: string,
  messageId: string,
  rows: Omit<typeof citation.$inferInsert, "messageId" | "userId" | "id">[],
) {
  if (!rows.length) return;
  await tx.insert(citation).values(rows.map((r) => ({ ...r, messageId, userId })));
}

export async function sourceRefs(tx: Tx, userId: string, chunkIds: string[]): Promise<SourceRef[]> {
  if (!chunkIds.length) return [];
  const rows = await tx
    .select({
      chunkId: chunk.id,
      documentId: chunk.documentId,
      documentTitle: document.title,
      heading: chunk.heading,
      page: chunk.pageStart,
    })
    .from(chunk)
    .innerJoin(document, eq(document.id, chunk.documentId))
    .where(and(eq(chunk.userId, userId), inArray(chunk.id, chunkIds)));
  const byId = new Map(rows.map((r) => [r.chunkId, r]));
  return chunkIds.flatMap((id) => {
    const r = byId.get(id);
    return r ? [r] : [];
  });
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : 0);

/** The steps line under an answer, rebuilt from the stored trace (counts and timings only). */
function stepsFrom(trace: unknown): MessageSteps | null {
  if (!trace || typeof trace !== "object" || !("candidates" in trace)) return null;
  const t = trace as Record<string, unknown>;
  const timings = (t.timings ?? {}) as Record<string, unknown>;
  return {
    rewritten: t.condensed === true,
    searched: num(t.candidates),
    relevant: num(t.selected),
    quotes: num(t.citations),
    verified: num(t.verified),
    ms: num(timings.total),
  };
}

function closestIds(trace: unknown): string[] {
  if (trace && typeof trace === "object" && "closestChunkIds" in trace) {
    const ids = (trace as { closestChunkIds: unknown }).closestChunkIds;
    if (Array.isArray(ids)) return ids.filter((x): x is string => typeof x === "string");
  }
  return [];
}

/** Messages with citations resolved against what still exists (deleted, superseded). */
export async function listMessages(
  tx: Tx,
  userId: string,
  conversationId: string,
  onlyIds?: string[],
): Promise<MessageView[]> {
  const msgs = await tx
    .select()
    .from(message)
    .where(
      and(
        eq(message.conversationId, conversationId),
        eq(message.userId, userId),
        onlyIds ? inArray(message.id, onlyIds) : undefined,
      ),
    )
    .orderBy(asc(message.createdAt));
  if (!msgs.length) return [];

  const cites = await tx
    .select({
      messageId: citation.messageId,
      marker: citation.marker,
      documentId: citation.documentId,
      versionId: citation.versionId,
      chunkId: citation.chunkId,
      quote: citation.quote,
      verified: citation.verified,
      page: citation.page,
      pageEnd: citation.pageEnd,
      documentTitle: document.title,
      currentVersionId: document.currentVersionId,
      versionNo: documentVersion.versionNo,
    })
    .from(citation)
    .leftJoin(document, eq(document.id, citation.documentId))
    .leftJoin(documentVersion, eq(documentVersion.id, citation.versionId))
    .where(
      and(
        eq(citation.userId, userId),
        inArray(
          citation.messageId,
          msgs.map((m) => m.id),
        ),
      ),
    )
    .orderBy(asc(citation.marker));

  const byMessage = new Map<string, CitationView[]>();
  for (const c of cites) {
    const deleted = c.documentId === null;
    const view: CitationView = {
      marker: c.marker,
      documentId: c.documentId,
      versionId: c.versionId,
      chunkId: c.chunkId,
      documentTitle: c.documentTitle,
      versionNo: c.versionNo,
      quote: c.quote,
      verified: c.verified,
      page: c.page,
      pageEnd: c.pageEnd,
      deleted,
      superseded: !deleted && c.currentVersionId !== c.versionId,
    };
    byMessage.set(c.messageId, [...(byMessage.get(c.messageId) ?? []), view]);
  }

  const out: MessageView[] = [];
  for (const m of msgs) {
    const ids = m.outcome === "abstained" ? closestIds(m.trace) : [];
    out.push({
      id: m.id,
      role: m.role,
      content: m.content,
      outcome: m.outcome,
      createdAt: m.createdAt.toISOString(),
      citations: byMessage.get(m.id) ?? [],
      closest: await sourceRefs(tx, userId, ids),
      // Older answers may hold offers ("Do you want...?") that can't be asked; hide those.
      followUps: m.outcome === "answered" ? (m.followUps ?? []).filter(isAskableFollowUp) : [],
      steps: m.role === "assistant" && m.outcome !== "error" ? stepsFrom(m.trace) : null,
      visual: m.outcome === "answered" ? (m.visual ?? null) : null,
      research: m.role === "assistant" ? (m.research ?? null) : null,
      mode: m.mode,
    });
  }
  return out;
}

export async function getSourcePassage(
  tx: Tx,
  userId: string,
  chunkId: string,
): Promise<SourcePassage | null> {
  const [row] = await tx
    .select({
      chunkId: chunk.id,
      documentId: chunk.documentId,
      versionId: chunk.versionId,
      documentTitle: document.title,
      versionNo: documentVersion.versionNo,
      currentVersionId: document.currentVersionId,
      heading: chunk.heading,
      content: chunk.content,
      kind: chunk.kind,
      page: chunk.pageStart,
      pageEnd: chunk.pageEnd,
    })
    .from(chunk)
    .innerJoin(document, eq(document.id, chunk.documentId))
    .innerJoin(documentVersion, eq(documentVersion.id, chunk.versionId))
    .where(and(eq(chunk.id, chunkId), eq(chunk.userId, userId)));
  if (!row) return null;
  const { currentVersionId, ...rest } = row;
  return { ...rest, isCurrent: currentVersionId === row.versionId };
}
