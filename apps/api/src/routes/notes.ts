import { createNoteSchema, ERROR_CODES } from "@viq/shared";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { withUser } from "../db/with-user";
import { HttpError } from "../lib/errors";
import { currentUser, requireUser } from "../middleware/require-user";
import * as repo from "../repositories/notes";
import { noteToDocx } from "../services/export/docx";
import { startNote } from "../services/notes";

const createLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  keyGenerator: (req) => req.user?.id ?? "anon",
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(
      new HttpError(
        429,
        ERROR_CODES.rateLimited,
        "That's a lot of notes. Please wait a few minutes.",
      ),
    ),
});

const idParams = z.object({ id: z.uuid() });
const listQuery = z.object({ documentId: z.uuid().optional() });

/** A safe ASCII filename for Content-Disposition (the browser names the download from it). */
const fileName = (title: string) =>
  `${
    title
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 80) || "notes"
  }.docx`;

export const notesRouter = Router();
notesRouter.use(requireUser);

notesRouter.get("/", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { documentId } = listQuery.parse(req.query);
  res.json({ notes: await withUser(userId, (tx) => repo.listNotes(tx, userId, documentId)) });
});

notesRouter.post("/", createLimiter, async (req, res) => {
  const { id: userId } = currentUser(req);
  const { documentId, kind, language } = createNoteSchema.parse(req.body);
  const id = await startNote(userId, documentId, kind, language);
  const created = await withUser(userId, (tx) => repo.getNote(tx, userId, id));
  res.status(202).json(created);
});

notesRouter.get("/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const found = await withUser(userId, (tx) => repo.getNote(tx, userId, id));
  if (!found) throw HttpError.notFound("Notes");
  res.json(found);
});

notesRouter.delete("/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const ok = await withUser(userId, (tx) => repo.deleteNote(tx, userId, id));
  if (!ok) throw HttpError.notFound("Notes");
  res.status(204).end();
});

/** Word download. PDF is made in the browser (print), which shapes every Indian script correctly. */
notesRouter.get("/:id/docx", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const found = await withUser(userId, (tx) => repo.getNote(tx, userId, id));
  if (!found) throw HttpError.notFound("Notes");
  if (!found.content)
    throw new HttpError(409, ERROR_CODES.conflict, "These notes aren't ready yet.");
  const bytes = await noteToDocx(found);
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  );
  res.setHeader("Content-Disposition", `attachment; filename="${fileName(found.content.title)}"`);
  res.setHeader("Cache-Control", "no-store");
  res.send(bytes);
});
