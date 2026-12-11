import { type ChatEvent, type ChatStage, ERROR_CODES, type MessageView } from "@viq/shared";
import { withUser } from "../db/with-user";
import { HttpError } from "../lib/errors";
import { logger } from "../lib/logger";
import { writeAnswer } from "../rag/answer";
import { condenseQuestion } from "../rag/condense";
import { type Graded, gradePassages } from "../rag/grade";
import { hybridSearch } from "../rag/retrieve";
import * as repo from "../repositories/chat";
import { getSpaceRow } from "../repositories/spaces";
import { embedQuery } from "./ai/embeddings";

const CANDIDATES = 16;
const MAX_CONTEXT = 6;
/** A passage must at least partly answer the question (grade 2+) to be used. */
const MIN_RELEVANCE = 2;
/** Fewer than half the citations checking out means we don't trust the answer. */
const MIN_VERIFIED_SHARE = 0.5;

export const ABSTAIN_TEXT = {
  noDocuments:
    "You don't have any processed documents yet. Upload one and ask again once it's ready.",
  scopeGone: "The documents this chat was about have been deleted, so there is nothing to search.",
  emptySpace: "This space has no documents yet. Add some to it and ask again.",
  notFound:
    "I couldn't find an answer to this in your documents. The closest passages are below in case the answer is phrased differently there.",
  unverified:
    "I found related passages, but I couldn't check an answer against them word for word, so I'm not giving one. The closest passages are below.",
} as const;

type Emit = (event: ChatEvent) => void;

const titleFrom = (q: string) => (q.length > 60 ? `${q.slice(0, 57).trimEnd()}…` : q);

/**
 * Answers one question in a conversation:
 * condense → hybrid search → grade → (abstain?) → write with quotes → verify quotes → save.
 * Emits progress for the UI. Never logs the question, passages or answer.
 */
export async function ask(userId: string, conversationId: string, question: string, emit: Emit) {
  const started = Date.now();
  const timings: Record<string, number> = {};
  const lap = (name: string, from: number) => {
    timings[name] = Date.now() - from;
  };
  const stage = (s: ChatStage) => emit({ type: "status", stage: s });

  const setup = await withUser(userId, async (tx) => {
    const convo = await repo.getConversation(tx, userId, conversationId);
    if (!convo) throw HttpError.notFound("Conversation");
    const history = await repo.recentTurns(tx, userId, conversationId);
    const isFirst = (await repo.countMessages(tx, userId, conversationId)) === 0;
    const space = convo.spaceId ? await getSpaceRow(tx, userId, convo.spaceId) : null;
    const scopeIds = space
      ? await repo.spaceDocumentIds(tx, userId, space.id)
      : convo.scope.type === "documents"
        ? await repo.existingDocumentIds(tx, userId, convo.scope.documentIds)
        : null;
    const searchable = await repo.countSearchableDocuments(tx, userId);
    const userMsg = await repo.insertMessage(tx, userId, {
      conversationId,
      role: "user",
      content: question,
      outcome: null,
      trace: null,
    });
    await repo.touchConversation(
      tx,
      userId,
      conversationId,
      isFirst ? titleFrom(question) : undefined,
    );
    return {
      history,
      scopeIds,
      searchable,
      inSpace: Boolean(space),
      instructions: space?.instructions ?? "",
      userMessageId: userMsg.id,
    };
  });

  const trace: Record<string, unknown> = { scoped: setup.scopeIds !== null, space: setup.inSpace };

  const finish = async (
    outcome: "answered" | "abstained",
    content: string,
    extra: {
      citations?: Awaited<ReturnType<typeof writeAnswer>>["citations"];
      closest?: Graded[];
      followUps?: string[];
    } = {},
  ) => {
    timings.total = Date.now() - started;
    trace.timings = timings;
    trace.closestChunkIds = (extra.closest ?? []).map((c) => c.chunkId);
    const view = await withUser(userId, async (tx) => {
      const msg = await repo.insertMessage(tx, userId, {
        conversationId,
        role: "assistant",
        content,
        outcome,
        trace,
        followUps: extra.followUps?.length ? extra.followUps : null,
      });
      await repo.insertCitations(
        tx,
        userId,
        msg.id,
        (extra.citations ?? []).map((c) => ({
          marker: c.marker,
          documentId: c.source.documentId,
          versionId: c.source.versionId,
          chunkId: c.source.chunkId,
          quote: c.quote.slice(0, 1000),
          verified: c.verified,
          page: c.source.pageStart,
          pageEnd: c.source.pageEnd,
        })),
      );
      await repo.touchConversation(tx, userId, conversationId);
      const [m] = await repo.listMessages(tx, userId, conversationId, [msg.id]);
      return m as MessageView;
    });
    logger.info(
      {
        conversationId,
        outcome,
        ms: timings.total,
        citations: trace.citations ?? 0,
        verified: trace.verified ?? 0,
      },
      "question answered",
    );
    emit({ type: "done", message: view, userMessageId: setup.userMessageId });
  };

  try {
    if (setup.searchable === 0) return await finish("abstained", ABSTAIN_TEXT.noDocuments);
    if (setup.scopeIds !== null && setup.scopeIds.length === 0)
      return await finish(
        "abstained",
        setup.inSpace ? ABSTAIN_TEXT.emptySpace : ABSTAIN_TEXT.scopeGone,
      );

    stage("understanding");
    let t = Date.now();
    const query = await condenseQuestion(question, setup.history);
    trace.condensed = query !== question;
    lap("condense", t);

    stage("searching");
    t = Date.now();
    const embedding = await embedQuery(query);
    const candidates = await withUser(userId, (tx) =>
      hybridSearch(tx, userId, {
        query,
        embedding,
        documentIds: setup.scopeIds,
        limit: CANDIDATES,
      }),
    );
    lap("search", t);
    trace.candidates = candidates.length;
    trace.vectorHits = candidates.filter((c) => c.vectorRank !== null).length;
    trace.keywordHits = candidates.filter((c) => c.keywordRank !== null).length;
    if (!candidates.length) return await finish("abstained", ABSTAIN_TEXT.notFound);

    stage("ranking");
    t = Date.now();
    const { graded, ok } = await gradePassages(query, candidates);
    lap("grade", t);
    trace.gradingFallback = !ok;
    trace.grades = graded.map((g) => [
      g.relevance,
      Number(g.score.toFixed(4)),
      Number(g.similarity.toFixed(3)),
    ]);

    const ranked = [...graded].sort((a, b) => b.relevance - a.relevance || b.score - a.score);
    const closest = ranked.slice(0, 3);
    const context = ranked.filter((g) => g.relevance >= MIN_RELEVANCE).slice(0, MAX_CONTEXT);
    trace.selected = context.length;
    // Which documents the writer saw: deleting one of them also wipes this answer's follow-ups.
    trace.contextDocumentIds = [...new Set(context.map((c) => c.documentId))];
    if (!context.length) return await finish("abstained", ABSTAIN_TEXT.notFound, { closest });

    stage("writing");
    t = Date.now();
    const draft = await writeAnswer(query, context, setup.instructions);
    lap("answer", t);
    trace.status = draft.status;

    stage("checking");
    const verified = draft.citations.filter((c) => c.verified).length;
    trace.citations = draft.citations.length;
    trace.verified = verified;
    trace.repointed = draft.citations.filter((c) => c.repointed).length;
    trace.failures = draft.citations.flatMap((c) => (c.failure ? [c.failure] : []));
    if (draft.status === "insufficient")
      return await finish("abstained", ABSTAIN_TEXT.notFound, { closest });
    if (verified === 0 || verified / draft.citations.length < MIN_VERIFIED_SHARE)
      return await finish("abstained", ABSTAIN_TEXT.unverified, { closest });

    await finish("answered", draft.text, {
      citations: draft.citations,
      followUps: draft.followUps,
    });
  } catch (error) {
    const known = error instanceof HttpError;
    logger.error(
      { conversationId, err: known ? error.code : (error as Error).name },
      "question failed",
    );
    const msg = known
      ? error.message
      : "Something went wrong while answering. Please try again in a moment.";
    await withUser(userId, (tx) =>
      repo.insertMessage(tx, userId, {
        conversationId,
        role: "assistant",
        content: msg,
        outcome: "error",
        trace: { ...trace, timings },
      }),
    ).catch(() => undefined);
    emit({ type: "error", message: msg, code: known ? error.code : ERROR_CODES.internal });
  }
}
