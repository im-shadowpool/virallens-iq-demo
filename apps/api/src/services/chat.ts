import {
  type AnswerMode,
  type ChatEvent,
  type ChatStage,
  ERROR_CODES,
  type LanguageCode,
  type MessageView,
  type WebResearch,
} from "@viq/shared";
import { withUser } from "../db/with-user";
import { HttpError } from "../lib/errors";
import { logger } from "../lib/logger";
import { writeAnswer } from "../rag/answer";
import { condenseQuestion } from "../rag/condense";
import { type Graded, gradePassages } from "../rag/grade";
import { researchWeb, webResearchAvailable } from "../rag/research";
import { hybridSearch } from "../rag/retrieve";
import * as repo from "../repositories/chat";
import { getSettings } from "../repositories/settings";
import { getSpaceRow } from "../repositories/spaces";
import { embedQuery } from "./ai/embeddings";

const CANDIDATES = 16;
const MAX_CONTEXT = 6;
/** A passage must at least partly answer the question (grade 2+) to be used. */
const MIN_RELEVANCE = 2;
/** When nothing answers it, up to this many same-topic passages let us say what IS there. */
const MAX_RELATED = 4;
/** Fewer than half the citations checking out means we don't trust the answer. */
const MIN_VERIFIED_SHARE = 0.5;

export const ABSTAIN_TEXT = {
  noDocuments:
    "You don't have any processed documents yet. Upload one and ask again once it's ready.",
  scopeGone: "The documents this chat was about have been deleted, so there is nothing to search.",
  emptySpace: "This space has no documents yet. Add some to it and ask again.",
  notFound:
    "Your documents don't seem to cover this. The closest passages are below, in case it's phrased differently there.",
  unverified:
    "I found related passages, but I couldn't check an answer against them word for word, so I'm not giving one. The closest passages are below.",
} as const;

type Emit = (event: ChatEvent) => void;

/** How often draft text is sent while the answer is written: smooth, without one event per token. */
const DRAFT_EVERY_MS = 60;

/** Batches the answer's draft pieces into a few events a second. */
function draftSender(emit: Emit) {
  let buffer = "";
  let timer: ReturnType<typeof setTimeout> | null = null;
  let started = false;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!buffer) return;
    emit({ type: "draft", delta: buffer });
    buffer = "";
  };
  return {
    push(delta: string) {
      started = true;
      buffer += delta;
      timer ??= setTimeout(flush, DRAFT_EVERY_MS);
    },
    flush,
    /** The check failed (or the turn errored): take the draft off the screen. */
    discard() {
      if (timer) clearTimeout(timer);
      timer = null;
      buffer = "";
      if (started) emit({ type: "draft_discarded" });
      started = false;
    },
  };
}

export type AskOptions = { mode?: AnswerMode; language?: LanguageCode };

/** Space instructions first (they define the space), then the user's own standing preferences. */
function combineInstructions(space: string, personal: string) {
  return [
    space.trim() ? `For this space:\n${space.trim()}` : "",
    personal.trim() ? `About the user and how they like answers:\n${personal.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

const titleFrom = (q: string) => (q.length > 60 ? `${q.slice(0, 57).trimEnd()}…` : q);

/**
 * Answers one question in a conversation:
 * condense → hybrid search → grade → (abstain?) → write with quotes → verify quotes → save.
 * Emits progress for the UI. Never logs the question, passages or answer.
 */
export async function ask(
  userId: string,
  conversationId: string,
  question: string,
  emit: Emit,
  options: AskOptions = {},
) {
  const mode = options.mode ?? "documents";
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
    const settings = await getSettings(tx, userId);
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
      instructions: combineInstructions(space?.instructions ?? "", settings.personalInstructions),
      settings,
      userMessageId: userMsg.id,
    };
  });

  const language = options.language ?? setup.settings.language;
  const trace: Record<string, unknown> = {
    scoped: setup.scopeIds !== null,
    space: setup.inSpace,
    mode,
    language,
  };
  let query = question;
  const draft = draftSender(emit);

  const finish = async (
    outcome: "answered" | "abstained",
    content: string,
    extra: {
      citations?: Awaited<ReturnType<typeof writeAnswer>>["citations"];
      closest?: Graded[];
      followUps?: string[];
      visual?: Awaited<ReturnType<typeof writeAnswer>>["visual"];
    } = {},
  ) => {
    if (outcome === "answered") draft.flush();
    else draft.discard();
    let research: WebResearch | null = null;
    if (mode === "research") {
      stage("researching");
      const t = Date.now();
      try {
        research = await researchWeb(query, language, outcome === "answered");
      } catch (error) {
        // The document answer stands on its own; the web part is a bonus.
        logger.warn({ conversationId, err: (error as Error).name }, "web research failed");
      }
      timings.research = Date.now() - t;
      trace.webSources = research?.sources.length ?? 0;
    }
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
        visual: extra.visual ?? null,
        research,
        mode,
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
    query = await condenseQuestion(question, setup.history);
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
    let context = ranked.filter((g) => g.relevance >= MIN_RELEVANCE).slice(0, MAX_CONTEXT);
    // Nothing answers it: hand over same-topic passages so the answer can say what is missing and
    // what the documents do say. Those facts are cited and checked like any other answer.
    const relatedOnly = context.length === 0;
    if (relatedOnly) context = ranked.filter((g) => g.relevance === 1).slice(0, MAX_RELATED);
    trace.selected = context.length;
    trace.relatedOnly = relatedOnly;
    // Which documents the writer saw: deleting one of them also wipes this answer's follow-ups.
    trace.contextDocumentIds = [...new Set(context.map((c) => c.documentId))];
    if (!context.length) return await finish("abstained", ABSTAIN_TEXT.notFound, { closest });

    stage("writing");
    t = Date.now();
    const written = await writeAnswer(query, context, {
      ownerInstructions: setup.instructions,
      length: setup.settings.answerLength,
      rich: setup.settings.richAnswers,
      followUps: setup.settings.followUps,
      language,
      history: setup.history,
      asked: question,
      relatedOnly,
      onDraft: (delta) => draft.push(delta),
    });
    draft.flush();
    lap("answer", t);
    trace.status = written.status;
    trace.visual = written.visual?.type ?? null;

    stage("checking");
    const verified = written.citations.filter((c) => c.verified).length;
    trace.citations = written.citations.length;
    trace.verified = verified;
    trace.repointed = written.citations.filter((c) => c.repointed).length;
    trace.failures = written.citations.flatMap((c) => (c.failure ? [c.failure] : []));
    if (written.status === "insufficient")
      return await finish(
        "abstained",
        // The writer's own sentence about what's missing reads better than a stock line.
        written.text.trim()
          ? `${written.text.trim()} The closest passages are below, in case it's phrased differently there.`
          : ABSTAIN_TEXT.notFound,
        { closest },
      );
    if (verified === 0 || verified / written.citations.length < MIN_VERIFIED_SHARE)
      return await finish("abstained", ABSTAIN_TEXT.unverified, { closest });

    await finish("answered", written.text, {
      citations: written.citations,
      followUps: written.followUps,
      visual: written.visual,
    });
  } catch (error) {
    draft.discard();
    const known = error instanceof HttpError;
    logger.error(
      // The err serializer (safeError) keeps the message and code but not document text.
      { conversationId, err: known ? error.code : error },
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

/**
 * "Search the web instead", offered when an answer wasn't in the documents. Researches that
 * one question on the web and attaches the result to the same message, under its own "Beyond
 * your documents" heading. The document answer (an abstention) is left exactly as it was.
 * Only the standalone question goes to web search, never document text.
 */
export async function searchWebFor(
  userId: string,
  conversationId: string,
  messageId: string,
  options: { language?: LanguageCode } = {},
): Promise<MessageView> {
  const ctx = await withUser(userId, async (tx) => {
    const found = await repo.messageWithQuestion(tx, userId, conversationId, messageId);
    return found ? { ...found, settings: await getSettings(tx, userId) } : null;
  });
  if (!ctx) throw HttpError.notFound("Message");
  if (ctx.outcome !== "abstained" || !ctx.question)
    throw new HttpError(
      409,
      ERROR_CODES.conflict,
      "Only a question your documents couldn't answer can be searched on the web.",
    );
  const view = () =>
    withUser(userId, async (tx) => {
      const [m] = await repo.listMessages(tx, userId, conversationId, [messageId]);
      return m as MessageView;
    });
  if (ctx.hasResearch) return view();
  if (!(await webResearchAvailable()))
    throw new HttpError(
      503,
      ERROR_CODES.notConfigured,
      "Web search isn't available right now. Please try again later.",
    );

  const started = Date.now();
  const query = await condenseQuestion(ctx.question, ctx.history);
  const research = await researchWeb(query, options.language ?? ctx.settings.language, false);
  if (!research)
    throw new HttpError(
      404,
      ERROR_CODES.notFound,
      "The web search didn't find anything useful for this question.",
    );
  await withUser(userId, (tx) => repo.attachResearch(tx, userId, messageId, research));
  logger.info(
    { conversationId, ms: Date.now() - started, webSources: research.sources.length },
    "web search added",
  );
  return view();
}
