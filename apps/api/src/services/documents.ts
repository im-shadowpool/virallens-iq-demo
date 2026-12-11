import { createHash, randomUUID } from "node:crypto";
import { ERROR_CODES, STORAGE_QUOTA_BYTES, UPLOAD_LIMITS, type UploadResult } from "@viq/shared";
import { withUser } from "../db/with-user";
import { detectFileType } from "../ingest/detect";
import { fetchLink } from "../ingest/fetch-link";
import { htmlToMarkdown } from "../ingest/html-to-markdown";
import { enqueueVersion } from "../jobs/runner";
import { HttpError } from "../lib/errors";
import { logger } from "../lib/logger";
import * as repo from "../repositories/documents";
import { QUOTA_MESSAGE, QuotaExceededError, usedBytes } from "../repositories/storage";
import { deleteObjects, putObject, storageKey } from "./storage/r2";

export type IncomingFile = { originalname: string; buffer: Buffer; size: number };

/** Browsers send multipart filenames as latin1 bytes; turn them back into UTF-8. */
export function decodeFilename(name: string) {
  const decoded = Buffer.from(name, "latin1").toString("utf8");
  return decoded.includes("\uFFFD") ? name : decoded;
}

export function titleFromFilename(filename: string) {
  return (
    filename
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200) || "Untitled document"
  );
}

const quotaToHttp = (error: unknown) =>
  error instanceof QuotaExceededError
    ? new HttpError(413, ERROR_CODES.tooLarge, QUOTA_MESSAGE)
    : error;

const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

/** Checks a file and stores it. Returns either a ready-to-insert version or a reason to reject. */
async function prepare(userId: string, documentId: string, file: IncomingFile) {
  const filename = decodeFilename(file.originalname);
  const mimeType = detectFileType(filename, file.buffer);
  if (!mimeType) {
    return {
      filename,
      reason:
        "Only PDF, Word (.docx), text, Markdown and image (PNG, JPEG, WebP) files are supported.",
    } as const;
  }
  if (file.size === 0) return { filename, reason: "This file is empty." } as const;
  const versionId = randomUUID();
  const key = storageKey(userId, documentId, versionId, filename);
  return {
    filename,
    version: {
      id: versionId,
      filename,
      mimeType,
      sizeBytes: file.size,
      sha256: sha256(file.buffer),
      storageKey: key,
    },
    bytes: file.buffer,
  } as const;
}

export async function uploadDocuments(
  userId: string,
  files: IncomingFile[],
): Promise<UploadResult> {
  const result: UploadResult = { accepted: [], rejected: [] };
  let existing = await withUser(userId, (tx) => repo.countDocuments(tx, userId));
  let used = await withUser(userId, (tx) => usedBytes(tx, userId));

  for (const file of files) {
    if (existing >= UPLOAD_LIMITS.maxDocumentsPerUser) {
      result.rejected.push({
        filename: decodeFilename(file.originalname),
        reason: `You've reached the limit of ${UPLOAD_LIMITS.maxDocumentsPerUser} documents. Delete one to add more.`,
      });
      continue;
    }
    const documentId = randomUUID();
    const prepared = await prepare(userId, documentId, file);
    if ("reason" in prepared) {
      result.rejected.push({ filename: prepared.filename, reason: prepared.reason ?? "Rejected" });
      continue;
    }
    if (used + prepared.version.sizeBytes > STORAGE_QUOTA_BYTES) {
      result.rejected.push({ filename: prepared.filename, reason: QUOTA_MESSAGE });
      continue;
    }
    const duplicate = await withUser(userId, (tx) =>
      repo.findBySha(tx, userId, prepared.version.sha256),
    );
    if (duplicate) {
      result.rejected.push({
        filename: prepared.filename,
        reason: `You already uploaded this exact file as "${duplicate.title}".`,
      });
      continue;
    }

    // Store first, then record: a failed upload leaves no half-created document behind.
    await putObject(prepared.version.storageKey, prepared.bytes, prepared.version.mimeType);
    try {
      await withUser(userId, (tx) =>
        repo.createDocumentWithVersion(tx, userId, {
          documentId,
          title: titleFromFilename(prepared.filename),
          version: prepared.version,
        }),
      );
    } catch (error) {
      await deleteObjects([prepared.version.storageKey]).catch(() => undefined);
      if (error instanceof QuotaExceededError) {
        result.rejected.push({ filename: prepared.filename, reason: QUOTA_MESSAGE });
        continue;
      }
      throw error;
    }
    existing++;
    used += prepared.version.sizeBytes;
    enqueueVersion({ userId, versionId: prepared.version.id });
    result.accepted.push({
      documentId,
      versionId: prepared.version.id,
      filename: prepared.filename,
    });
  }
  logger.info(
    { accepted: result.accepted.length, rejected: result.rejected.length },
    "upload handled",
  );
  return result;
}

const slug = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 60)
    .toLowerCase() || "web-page";

/**
 * Saves a web page (or a linked PDF or text file) as a document. The page is converted to
 * Markdown once, stored like an upload, and processed by the same pipeline.
 */
export async function addLink(userId: string, rawUrl: string) {
  const existing = await withUser(userId, (tx) => repo.countDocuments(tx, userId));
  if (existing >= UPLOAD_LIMITS.maxDocumentsPerUser) {
    throw new HttpError(
      409,
      ERROR_CODES.conflict,
      `You've reached the limit of ${UPLOAD_LIMITS.maxDocumentsPerUser} documents. Delete one to add more.`,
    );
  }
  const page = await fetchLink(rawUrl);
  const host = new URL(page.url).hostname.replace(/^www\./, "");
  let title = host;
  let file: IncomingFile;
  if (page.contentType === "application/pdf") {
    title = titleFromFilename(
      decodeURIComponent(new URL(page.url).pathname.split("/").pop() || host),
    );
    file = { originalname: `${slug(title)}.pdf`, buffer: page.bytes, size: page.bytes.length };
  } else {
    const text = page.bytes.toString("utf8");
    let markdown = text;
    if (page.contentType === "text/html" || page.contentType === "application/xhtml+xml") {
      const converted = htmlToMarkdown(text, host);
      title = converted.title;
      markdown = converted.markdown;
    }
    if (markdown.replace(/\s+/g, "").length < 200) {
      throw new HttpError(
        422,
        ERROR_CODES.badRequest,
        "That page has almost no readable text (it may need JavaScript or a sign-in). Save it as a PDF and upload it instead.",
      );
    }
    const buffer = Buffer.from(markdown, "utf8");
    file = { originalname: `${slug(title)}.md`, buffer, size: buffer.length };
  }

  const documentId = randomUUID();
  const prepared = await prepare(userId, documentId, file);
  if ("reason" in prepared)
    throw new HttpError(415, ERROR_CODES.unsupported, prepared.reason ?? "Unsupported");
  const duplicate = await withUser(userId, (tx) =>
    repo.findBySha(tx, userId, prepared.version.sha256),
  );
  if (duplicate) {
    throw new HttpError(
      409,
      ERROR_CODES.conflict,
      `You already saved this page as "${duplicate.title}".`,
    );
  }
  await putObject(prepared.version.storageKey, prepared.bytes, prepared.version.mimeType);
  try {
    await withUser(userId, (tx) =>
      repo.createDocumentWithVersion(tx, userId, {
        documentId,
        title: title.slice(0, 200) || host,
        version: prepared.version,
        sourceUrl: page.url,
      }),
    );
  } catch (error) {
    await deleteObjects([prepared.version.storageKey]).catch(() => undefined);
    throw quotaToHttp(error);
  }
  enqueueVersion({ userId, versionId: prepared.version.id });
  logger.info({ documentId, bytes: file.size }, "link saved");
  return { documentId, versionId: prepared.version.id, title };
}

export async function uploadNewVersion(userId: string, documentId: string, file: IncomingFile) {
  const doc = await withUser(userId, (tx) => repo.getDocument(tx, userId, documentId));
  if (!doc) throw HttpError.notFound("Document");
  const prepared = await prepare(userId, documentId, file);
  if ("reason" in prepared) {
    throw new HttpError(415, ERROR_CODES.unsupported, prepared.reason ?? "Unsupported file");
  }
  const latest = doc.versions[0];
  const latestSha = latest
    ? await withUser(userId, (tx) => repo.getVersion(tx, userId, documentId, latest.id)).then(
        (v) => v?.sha256,
      )
    : undefined;
  if (latestSha === prepared.version.sha256) {
    throw new HttpError(409, ERROR_CODES.conflict, "This file is identical to the latest version.");
  }

  await putObject(prepared.version.storageKey, prepared.bytes, prepared.version.mimeType);
  let versionNo: number | null;
  try {
    versionNo = await withUser(userId, (tx) =>
      repo.createVersion(tx, userId, documentId, prepared.version),
    );
  } catch (error) {
    await deleteObjects([prepared.version.storageKey]).catch(() => undefined);
    throw quotaToHttp(error);
  }
  if (versionNo === null) {
    await deleteObjects([prepared.version.storageKey]).catch(() => undefined);
    throw HttpError.notFound("Document");
  }
  enqueueVersion({ userId, versionId: prepared.version.id });
  return { documentId, versionId: prepared.version.id, versionNo };
}

/**
 * Delete means gone. Storage objects go first: if that fails we stop, and the document stays
 * listed so the user can retry, rather than leaving invisible files behind.
 */
export async function deleteDocument(userId: string, documentId: string) {
  const keys = await withUser(userId, (tx) => repo.storageKeysFor(tx, userId, documentId));
  if (keys.length === 0) {
    const exists = await withUser(userId, (tx) => repo.getDocument(tx, userId, documentId));
    if (!exists) throw HttpError.notFound("Document");
  }
  await deleteObjects(keys);
  const deleted = await withUser(userId, (tx) => repo.deleteDocumentRows(tx, userId, documentId));
  if (!deleted) throw HttpError.notFound("Document");
  logger.info({ documentId, objects: keys.length }, "document deleted");
}
