import {
  addLinkSchema,
  ERROR_CODES,
  moveDocumentsSchema,
  UPLOAD_LIMITS,
  updateDocumentSchema,
} from "@viq/shared";
import { type NextFunction, type Request, type Response, Router } from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { z } from "zod";
import { withUser } from "../db/with-user";
import { enqueueVersion } from "../jobs/runner";
import { HttpError } from "../lib/errors";
import { currentUser, requireUser } from "../middleware/require-user";
import * as repo from "../repositories/documents";
import { changeSpaceDocuments, getSpaceRow, moveDocuments } from "../repositories/spaces";
import { addLink, deleteDocument, uploadDocuments, uploadNewVersion } from "../services/documents";
import { signedDownloadUrl } from "../services/storage/r2";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: UPLOAD_LIMITS.maxFileBytes, files: UPLOAD_LIMITS.maxFilesPerUpload },
});

/** Multer's own errors become our error shape with friendly words. */
function handleUpload(field: "files" | "file") {
  const mw =
    field === "files"
      ? upload.array("files", UPLOAD_LIMITS.maxFilesPerUpload)
      : upload.single("file");
  return (req: Request, res: Response, next: NextFunction) =>
    mw(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        const mb = UPLOAD_LIMITS.maxFileBytes / 1024 / 1024;
        const message =
          err.code === "LIMIT_FILE_SIZE"
            ? `Files can be up to ${mb} MB.`
            : err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE"
              ? `Upload up to ${UPLOAD_LIMITS.maxFilesPerUpload} files at a time.`
              : "The upload couldn't be read.";
        next(
          new HttpError(
            err.code === "LIMIT_FILE_SIZE" ? 413 : 400,
            err.code === "LIMIT_FILE_SIZE" ? ERROR_CODES.tooLarge : ERROR_CODES.badRequest,
            message,
          ),
        );
        return;
      }
      next(err);
    });
}

const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => req.user?.id ?? "anon",
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(
      new HttpError(429, ERROR_CODES.rateLimited, "Too many uploads. Please wait a few minutes."),
    ),
});

const idParams = z.object({ id: z.uuid() });
const versionParams = z.object({ id: z.uuid(), versionId: z.uuid() });

export const documentsRouter = Router();
documentsRouter.use(requireUser);

documentsRouter.get("/", async (req, res) => {
  const { id: userId } = currentUser(req);
  const documents = await withUser(userId, (tx) => repo.listDocuments(tx, userId));
  res.json({ documents });
});

documentsRouter.post("/", uploadLimiter, handleUpload("files"), async (req, res) => {
  const { id: userId } = currentUser(req);
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0)
    throw new HttpError(400, ERROR_CODES.badRequest, "Choose at least one file.");
  const spaceId = await ownedSpace(userId, req.query.spaceId);
  const result = await uploadDocuments(userId, files);
  if (spaceId && result.accepted.length) {
    const ids = result.accepted.map((a) => a.documentId);
    await withUser(userId, (tx) => changeSpaceDocuments(tx, userId, spaceId, ids, []));
  }
  res.status(201).json(result);
});

/** An optional ?spaceId= (or body field) that must name one of this user's spaces. */
async function ownedSpace(userId: string, raw: unknown) {
  if (raw === undefined || raw === "") return null;
  const id = z.uuid().parse(raw);
  const found = await withUser(userId, (tx) => getSpaceRow(tx, userId, id));
  if (!found) throw HttpError.notFound("Space");
  return id;
}

const linkLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.user?.id ?? "anon",
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new HttpError(429, ERROR_CODES.rateLimited, "Too many links. Please wait a few minutes.")),
});

documentsRouter.post("/links", linkLimiter, async (req, res) => {
  const { id: userId } = currentUser(req);
  const parsed = addLinkSchema.safeParse(req.body);
  if (!parsed.success)
    throw new HttpError(
      422,
      ERROR_CODES.badRequest,
      parsed.error.issues[0]?.message ?? "Enter a full web address.",
    );
  const { url, spaceId: rawSpace } = parsed.data;
  const spaceId = await ownedSpace(userId, rawSpace);
  const saved = await addLink(userId, url);
  if (spaceId)
    await withUser(userId, (tx) =>
      changeSpaceDocuments(tx, userId, spaceId, [saved.documentId], []),
    );
  res.status(201).json(saved);
});

/** Move files into a space (out of any other), or back to the library with spaceId null. */
documentsRouter.post("/move", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { documentIds, spaceId } = moveDocumentsSchema.parse(req.body);
  await withUser(userId, async (tx) => {
    if (spaceId && !(await getSpaceRow(tx, userId, spaceId))) throw HttpError.notFound("Space");
    await moveDocuments(tx, userId, documentIds, spaceId);
  });
  res.status(204).end();
});

documentsRouter.get("/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const doc = await withUser(userId, (tx) => repo.getDocument(tx, userId, id));
  if (!doc) throw HttpError.notFound("Document");
  res.json(doc);
});

documentsRouter.patch("/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  const patch = updateDocumentSchema.parse(req.body);
  const ok = await withUser(userId, (tx) => repo.updateDocument(tx, userId, id, patch));
  if (!ok) throw HttpError.notFound("Document");
  res.status(204).end();
});

documentsRouter.delete("/:id", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  await deleteDocument(userId, id);
  res.status(204).end();
});

documentsRouter.post("/:id/versions", uploadLimiter, handleUpload("file"), async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id } = idParams.parse(req.params);
  if (!req.file) throw new HttpError(400, ERROR_CODES.badRequest, "Choose a file.");
  res.status(201).json(await uploadNewVersion(userId, id, req.file));
});

documentsRouter.post("/:id/versions/:versionId/retry", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id, versionId } = versionParams.parse(req.params);
  const v = await withUser(userId, (tx) => repo.getVersion(tx, userId, id, versionId));
  if (!v) throw HttpError.notFound("Version");
  if (v.status !== "failed")
    throw new HttpError(409, ERROR_CODES.conflict, "Only failed versions can be retried.");
  await withUser(userId, (tx) => repo.resetVersionForRetry(tx, userId, versionId));
  enqueueVersion({ userId, versionId });
  res.status(202).end();
});

/** A five-minute link to the original file, for checking a citation in context. */
documentsRouter.get("/:id/versions/:versionId/file", async (req, res) => {
  const { id: userId } = currentUser(req);
  const { id, versionId } = versionParams.parse(req.params);
  const v = await withUser(userId, (tx) => repo.getVersion(tx, userId, id, versionId));
  if (!v) throw HttpError.notFound("Version");
  res.json({ url: await signedDownloadUrl(v.storageKey, v.filename, v.mimeType) });
});
