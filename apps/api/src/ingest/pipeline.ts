import { isImageMime, UPLOAD_LIMITS, type VersionStatus } from "@viq/shared";
import { and, eq } from "drizzle-orm";
import { chunk, document, documentVersion } from "../db/schema";
import { withUser } from "../db/with-user";
import { env } from "../lib/env";
import { logger } from "../lib/logger";
import { embedPassages } from "../services/ai/embeddings";
import { getObjectBytes } from "../services/storage/r2";
import { generateBrief } from "./brief";
import { type ChunkDraft, chunkBlocks, embeddingText } from "./chunk";
import { findScannedPages, ocrAvailable, ocrImage, ocrPdfPages } from "./ocr";
import { parseDocx } from "./parse-docx";
import { parsePdf } from "./parse-pdf";
import { parseText } from "./parse-text";
import { type Block, IngestError, type ParsedDocument } from "./types";

async function setStatus(userId: string, versionId: string, status: VersionStatus, progress = 0) {
  await withUser(userId, (tx) =>
    tx
      .update(documentVersion)
      .set({ status, progress })
      .where(and(eq(documentVersion.id, versionId), eq(documentVersion.userId, userId))),
  );
}

/**
 * Unfinished documents are re-queued when the API boots. A file that runs the server out of
 * memory would otherwise be picked up again after every restart and keep the API down.
 */
export const MAX_ATTEMPTS = 3;

export const GAVE_UP =
  "The server couldn't finish reading this file after several tries. It may be too large. Try again, or upload a smaller file.";

async function setVersion(
  userId: string,
  versionId: string,
  values: Partial<typeof documentVersion.$inferInsert>,
) {
  await withUser(userId, (tx) =>
    tx
      .update(documentVersion)
      .set(values)
      .where(and(eq(documentVersion.id, versionId), eq(documentVersion.userId, userId))),
  );
}

type Parsed = ParsedDocument & { ocrPages: number | null; notice: string | null };

const NO_OCR =
  "This looks like a scanned document (no text layer), and reading scans needs the AI service, which isn't set up.";

/**
 * Reads the file into blocks. PDF pages with no text layer and photos go through OCR;
 * pages past OCR_MAX_PAGES are skipped and the user is told.
 */
async function parse(
  bytes: Uint8Array,
  mimeType: string,
  onOcrProgress: (done: number) => Promise<void>,
): Promise<Parsed> {
  if (isImageMime(mimeType)) {
    if (!ocrAvailable()) throw new IngestError(NO_OCR);
    const blocks = await ocrImage(bytes, mimeType);
    return { blocks, pageCount: 1, ocrPages: 1, notice: null };
  }
  if (mimeType.includes("wordprocessingml"))
    return { ...(await parseDocx(bytes)), ocrPages: null, notice: null };
  if (mimeType !== "application/pdf") return { ...parseText(bytes), ocrPages: null, notice: null };

  const parsed = await parsePdf(bytes, UPLOAD_LIMITS.maxPages);
  const scanned = findScannedPages(parsed.charsPerPage ?? []);
  if (!scanned.length) return { ...parsed, ocrPages: null, notice: null };
  if (!ocrAvailable() || env.OCR_MAX_PAGES === 0) {
    // A mostly-text PDF with a few image pages still works without OCR.
    if (scanned.length < (parsed.pageCount ?? 0))
      return { ...parsed, ocrPages: null, notice: null };
    throw new IngestError(NO_OCR);
  }
  const toRead = scanned.slice(0, env.OCR_MAX_PAGES);
  const ocr = await ocrPdfPages(bytes, toRead, onOcrProgress);
  const blocks: Block[] = [...parsed.blocks];
  for (const extra of ocr.values()) blocks.push(...extra);
  // Stable sort: text-layer blocks keep their order, OCR pages slot in by page number.
  blocks.sort((a, b) => (a.page ?? 0) - (b.page ?? 0));
  const skipped = scanned.length - toRead.length;
  return {
    blocks,
    pageCount: parsed.pageCount,
    ocrPages: toRead.length,
    notice: skipped
      ? `${toRead.length} scanned pages were read with OCR. The other ${skipped} were skipped (the limit is ${env.OCR_MAX_PAGES} per document), so answers can't use them.`
      : null,
  };
}

/**
 * upload → parse → chunk → embed → brief → ready.
 * Idempotent: re-running a version replaces its chunks. Each stage is its own short transaction,
 * so no database transaction stays open during slow work.
 */
export async function processVersion(
  userId: string,
  versionId: string,
  /** Where the file bytes come from; the eval harness reads local files instead of R2. */
  loadBytes: (storageKey: string) => Promise<Uint8Array> = getObjectBytes,
): Promise<void> {
  const started = Date.now();
  const v = await withUser(userId, async (tx) => {
    const [row] = await tx
      .select()
      .from(documentVersion)
      .where(and(eq(documentVersion.id, versionId), eq(documentVersion.userId, userId)));
    if (!row) return null;
    const [doc] = await tx
      .select({ title: document.title })
      .from(document)
      .where(and(eq(document.id, row.documentId), eq(document.userId, userId)));
    return { ...row, title: doc?.title ?? row.filename };
  });
  // Deleted while queued, or already done.
  if (!v || v.status === "ready") return;
  if (v.attempts >= MAX_ATTEMPTS) {
    logger.error({ versionId, attempts: v.attempts }, "gave up on document");
    await setVersion(userId, versionId, {
      status: "failed",
      error: GAVE_UP,
      progress: 0,
      attempts: 0,
    });
    return;
  }
  // Counted before any work and cleared when the run ends, so only a dead server leaves it up.
  await setVersion(userId, versionId, { attempts: v.attempts + 1 });

  try {
    await setStatus(userId, versionId, "parsing", 10);
    const bytes = await loadBytes(v.storageKey);
    const parsed = await parse(bytes, v.mimeType, (done) =>
      setStatus(userId, versionId, "parsing", 10 + Math.round(done * 85)),
    );
    const textLength = parsed.blocks.reduce(
      (n, b) => n + (b.kind === "table" ? b.rows.flat().join("").length : b.text.length),
      0,
    );
    if (textLength < 20) {
      throw new IngestError(
        parsed.ocrPages
          ? "We read this file with OCR but found no text in it. Is it blank or too blurry?"
          : "We couldn't find any text in this file.",
      );
    }

    await setStatus(userId, versionId, "chunking", 0);
    const drafts = chunkBlocks(parsed.blocks);

    await setStatus(userId, versionId, "embedding", 0);
    const vectors: number[][] = [];
    const STEP = 64;
    for (let i = 0; i < drafts.length; i += STEP) {
      vectors.push(...(await embedPassages(drafts.slice(i, i + STEP).map(embeddingText))));
      const progress = Math.round((Math.min(i + STEP, drafts.length) / drafts.length) * 100);
      await setStatus(userId, versionId, "embedding", progress);
    }

    await withUser(userId, async (tx) => {
      await tx.delete(chunk).where(and(eq(chunk.versionId, versionId), eq(chunk.userId, userId)));
      const rows = drafts.map((d: ChunkDraft, i) => ({
        userId,
        documentId: v.documentId,
        versionId,
        ordinal: i,
        kind: d.kind,
        heading: d.heading,
        content: d.content,
        pageStart: d.pageStart,
        pageEnd: d.pageEnd,
        tokenCount: d.tokenCount,
        embedding: vectors[i] ?? null,
      }));
      for (let i = 0; i < rows.length; i += 200) {
        await tx.insert(chunk).values(rows.slice(i, i + 200));
      }
    });

    await setStatus(userId, versionId, "briefing", 0);
    let brief = null;
    try {
      brief = await generateBrief(v.title, drafts);
    } catch (error) {
      // A brief is helpful, not essential: the document is still searchable without one.
      logger.warn({ versionId, err: error }, "brief generation failed");
    }

    await promote(userId, v.documentId, versionId, v.versionNo, parsed, brief);
    logger.info(
      { versionId, chunks: drafts.length, pages: parsed.pageCount, ms: Date.now() - started },
      "document version ready",
    );
  } catch (error) {
    const friendly =
      error instanceof IngestError
        ? error.message
        : "Something went wrong while reading this file.";
    logger.error({ versionId, err: error }, "document processing failed");
    await setVersion(userId, versionId, {
      status: "failed",
      error: friendly,
      progress: 0,
      attempts: 0,
    });
  }
}

/**
 * Makes this version the one used for answers, unless a newer version already won the race.
 * The previous current version is marked superseded and its chunks are removed, so it can never
 * be retrieved again (retrieval also joins on current_version_id).
 */
async function promote(
  userId: string,
  documentId: string,
  versionId: string,
  versionNo: number,
  parsed: Pick<Parsed, "pageCount" | "ocrPages" | "notice">,
  brief: Awaited<ReturnType<typeof generateBrief>> | null,
) {
  await withUser(userId, async (tx) => {
    const now = new Date();
    const [doc] = await tx
      .select({ currentVersionId: document.currentVersionId })
      .from(document)
      .where(and(eq(document.id, documentId), eq(document.userId, userId)))
      .for("update");
    if (!doc) return; // deleted meanwhile

    let currentNo = -1;
    if (doc.currentVersionId) {
      const [cur] = await tx
        .select({ versionNo: documentVersion.versionNo })
        .from(documentVersion)
        .where(
          and(eq(documentVersion.id, doc.currentVersionId), eq(documentVersion.userId, userId)),
        );
      currentNo = cur?.versionNo ?? -1;
    }

    const wins = versionNo > currentNo;
    await tx
      .update(documentVersion)
      .set({
        status: "ready",
        progress: 100,
        attempts: 0,
        readyAt: now,
        pageCount: parsed.pageCount,
        ocrPages: parsed.ocrPages,
        notice: parsed.notice,
        brief,
        error: null,
        supersededAt: wins ? null : now,
      })
      .where(and(eq(documentVersion.id, versionId), eq(documentVersion.userId, userId)));

    const loser = wins ? doc.currentVersionId : versionId;
    if (wins) {
      await tx
        .update(document)
        .set({ currentVersionId: versionId })
        .where(and(eq(document.id, documentId), eq(document.userId, userId)));
    }
    if (loser) {
      if (wins) {
        await tx
          .update(documentVersion)
          .set({ supersededAt: now })
          .where(and(eq(documentVersion.id, loser), eq(documentVersion.userId, userId)));
      }
      await tx.delete(chunk).where(and(eq(chunk.versionId, loser), eq(chunk.userId, userId)));
    }
  });
}
