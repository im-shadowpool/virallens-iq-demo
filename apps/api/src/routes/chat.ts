import {
  askSchema,
  type ChatEvent,
  createConversationSchema,
  ERROR_CODES,
  searchWebSchema,
  updateConversationSchema,
} from "@viq/shared";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { withUser } from "../db/with-user";
import { HttpError } from "../lib/errors";
import { currentUser, requireUser } from "../middleware/require-user";
import * as repo from "../repositories/chat";
import { getSpaceRow } from "../repositories/spaces";
import { ask, searchWebFor } from "../services/chat";

const askLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 40,
  keyGenerator: (req) => req.user?.id ?? "anon",
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(
      new HttpError(
        429,
        ERROR_CODES.rateLimited,
        "You're asking faster than we can answer. Please wait a few minutes.",
      ),
    ),
});

const idParams = z.object({ id: z.uuid() });
const listQuery = z.object({ archived: z.enum(["true", "false"]).optional() });
const chunkParams = z.object({ chunkId: z.uuid() });
const messageParams = z.object({ id: z.uuid(), messageId: z.uuid() });

export const chatRouter = Router();
chatRouter.use(requireUser);

chatRouter.get("/conversations", async (req, res) => {
  const { id: userId } = currentUser(req);
  const archived = listQuery.parse(req.query).archived === "true";
  res.json({
    conversations: await withUser(userId, (tx) => repo.listConversations(tx, userId, { archived })),
  });
});

/** Settings › Privacy › Delete all chats. Documents, spaces and notes stay. */
chatRouter.delete("/conversations", async (req, res) => {
  const { id: userId } = currentUser(req);
  const deleted = await withUser(userId, (tx) => repo.deleteAllConversations(tx, userId));
  res.json({ deleted });
});

chatRouter.post("/conversations", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { scope, spaceId } = createConversationSchema.parse(req.body);
  const convo = await withUser(userId, async (tx) => {
    if (spaceId) {
      if (!(await getSpaceRow(tx, userId, spaceId))) throw HttpError.notFound("Space");
      return repo.createConversation(tx, userId, { type: "all" }, spaceId);
    }
    if (scope.type === "documents") {
      const found = await repo.existingDocumentIds(tx, userId, scope.documentIds);
      if (found.length !== new Set(scope.documentIds).size) throw HttpError.notFound("Document");
    }
    return repo.createConversation(tx, userId, scope);
  });
  res.status(201).json(convo);
});

chatRouter.get("/conversations/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const detail = await withUser(userId, async (tx) => {
    const convo = await repo.getConversation(tx, userId, id);
    if (!convo) return null;
    return { ...convo, messages: await repo.listMessages(tx, userId, id) };
  });
  if (!detail) throw HttpError.notFound("Conversation");
  res.json(detail);
});

/** Rename, pin or archive (the sidebar's ⋯ menu). */
chatRouter.patch("/conversations/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const patch = updateConversationSchema.parse(req.body);
  const updated = await withUser(userId, (tx) => repo.updateConversation(tx, userId, id, patch));
  if (!updated) throw HttpError.notFound("Conversation");
  res.json(updated);
});

chatRouter.delete("/conversations/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const ok = await withUser(userId, (tx) => repo.deleteConversation(tx, userId, id));
  if (!ok) throw HttpError.notFound("Conversation");
  res.status(204).end();
});

/**
 * Ask a question. The response is a Server-Sent Events stream of ChatEvent objects:
 * status updates while we search and check, then one "done" (or "error").
 * Validation and 404s happen before the stream opens, so they come back as normal JSON errors.
 */
chatRouter.post("/conversations/:id/messages", askLimiter, async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const { question, mode, language } = askSchema.parse(req.body);
  const exists = await withUser(userId, (tx) => repo.getConversation(tx, userId, id));
  if (!exists) throw HttpError.notFound("Conversation");

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const send = (event: ChatEvent) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`);
  };
  // Keeps proxies from closing a quiet connection while the model thinks.
  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(": ping\n\n");
  }, 15_000);
  try {
    // If the client goes away we still finish and save, so the answer is there on reload.
    await ask(userId, id, question, send, { mode, language });
  } finally {
    clearInterval(heartbeat);
    res.end();
  }
});

/** "Search the web instead" on an answer the documents couldn't give. Returns the updated message. */
chatRouter.post("/conversations/:id/messages/:messageId/web", askLimiter, async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id, messageId } = messageParams.parse(req.params);
  const { language } = searchWebSchema.parse(req.body ?? {});
  res.json(await searchWebFor(userId, id, messageId, { language }));
});

chatRouter.get("/sources/:chunkId", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { chunkId } = chunkParams.parse(req.params);
  const passage = await withUser(userId, (tx) => repo.getSourcePassage(tx, userId, chunkId));
  if (!passage) throw HttpError.notFound("Passage");
  res.json(passage);
});
