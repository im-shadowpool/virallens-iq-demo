import {
  createSpaceSchema,
  ERROR_CODES,
  spaceDocumentsSchema,
  updateSpaceSchema,
} from "@viq/shared";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { withUser } from "../db/with-user";
import { HttpError } from "../lib/errors";
import { currentUser, requireUser } from "../middleware/require-user";
import * as repo from "../repositories/spaces";
import { suggestions } from "../services/spaces";

const idParams = z.object({ id: z.uuid() });
const MAX_SPACES = 50;

const suggestLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  keyGenerator: (req) => req.user?.id ?? "anon",
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new HttpError(429, ERROR_CODES.rateLimited, "Too many requests. Please wait a moment.")),
});

export const spacesRouter = Router();
spacesRouter.use(requireUser);

spacesRouter.get("/", async (req, res) => {
  const { id: userId } = currentUser(req);
  res.json({ spaces: await withUser(userId, (tx) => repo.listSpaces(tx, userId)) });
});

spacesRouter.post("/", async (req, res) => {
  const { id: userId } = currentUser(req);
  const input = createSpaceSchema.parse(req.body);
  const created = await withUser(userId, async (tx) => {
    if ((await repo.listSpaces(tx, userId)).length >= MAX_SPACES)
      throw new HttpError(409, ERROR_CODES.conflict, `You can have up to ${MAX_SPACES} spaces.`);
    return repo.createSpace(tx, userId, { name: input.name, instructions: input.instructions });
  });
  res.status(201).json(created);
});

spacesRouter.get("/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const space = await withUser(userId, (tx) => repo.getSpace(tx, userId, id));
  if (!space) throw HttpError.notFound("Space");
  res.json(space);
});

spacesRouter.patch("/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const input = updateSpaceSchema.parse(req.body);
  const ok = await withUser(userId, (tx) => repo.updateSpace(tx, userId, id, input));
  if (!ok) throw HttpError.notFound("Space");
  res.status(204).end();
});

spacesRouter.delete("/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const ok = await withUser(userId, (tx) => repo.deleteSpace(tx, userId, id));
  if (!ok) throw HttpError.notFound("Space");
  res.status(204).end();
});

spacesRouter.post("/:id/documents", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const { add, remove } = spaceDocumentsSchema.parse(req.body);
  await withUser(userId, async (tx) => {
    if (!(await repo.getSpaceRow(tx, userId, id))) throw HttpError.notFound("Space");
    await repo.changeSpaceDocuments(tx, userId, id, add, remove);
  });
  res.status(204).end();
});

spacesRouter.get("/:id/suggestions", suggestLimiter, async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  res.json(await suggestions(userId, id));
});
