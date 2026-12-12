import { z } from "zod";

/** Processing stages a document version moves through, in order. */
export const VERSION_STATUSES = [
  "queued",
  "parsing",
  "chunking",
  "embedding",
  "briefing",
  "ready",
  "failed",
] as const;
export const versionStatusSchema = z.enum(VERSION_STATUSES);
export type VersionStatus = z.infer<typeof versionStatusSchema>;

/** File types accepted in v1, keyed by MIME type. */
export const ACCEPTED_FILE_TYPES = {
  "application/pdf": { label: "PDF", extensions: [".pdf"] },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
    label: "Word",
    extensions: [".docx"],
  },
  "text/plain": { label: "Text", extensions: [".txt"] },
  "text/markdown": { label: "Markdown", extensions: [".md", ".markdown"] },
  "image/png": { label: "PNG image", extensions: [".png"] },
  "image/jpeg": { label: "JPEG image", extensions: [".jpg", ".jpeg"] },
  "image/webp": { label: "WebP image", extensions: [".webp"] },
} as const;

/** Photos and scans: read with OCR. */
export const IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const isImageMime = (mime: string) => (IMAGE_MIME_TYPES as readonly string[]).includes(mime);
export type AcceptedMimeType = keyof typeof ACCEPTED_FILE_TYPES;

export const UPLOAD_LIMITS = {
  maxFileBytes: 25 * 1024 * 1024,
  maxPages: 500,
  /** Fair-use cap; the 5 GB storage quota is the main limit. */
  maxDocumentsPerUser: 500,
  maxFilesPerUpload: 10,
} as const;

/** What the Document Brief contains (generated after ingestion). */
export const documentBriefSchema = z.object({
  summary: z.string(),
  documentType: z.string(),
  parties: z.array(z.string()),
  keyFacts: z.array(
    z.object({ label: z.string(), value: z.string(), page: z.number().int().nullable() }),
  ),
  outline: z.array(z.string()),
  suggestedQuestions: z.array(z.string()),
});
export type DocumentBrief = z.infer<typeof documentBriefSchema>;

/** Statuses that mean "still being processed". */
export const PROCESSING_STATUSES: readonly VersionStatus[] = [
  "queued",
  "parsing",
  "chunking",
  "embedding",
  "briefing",
];

export const versionSummarySchema = z.object({
  id: z.uuid(),
  versionNo: z.number().int(),
  filename: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().int(),
  status: versionStatusSchema,
  progress: z.number().int(),
  error: z.string().nullable(),
  pageCount: z.number().int().nullable(),
  /** Pages (or 1 for a photo) read with OCR because they had no text layer. */
  ocrPages: z.number().int().nullable(),
  /** Something worth knowing about how the file was read, e.g. OCR limits. */
  notice: z.string().nullable(),
  createdAt: z.iso.datetime(),
  readyAt: z.iso.datetime().nullable(),
  supersededAt: z.iso.datetime().nullable(),
});
export type VersionSummary = z.infer<typeof versionSummarySchema>;

export const documentSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  /** The version used for answers, if one has finished processing. */
  current: versionSummarySchema.nullable(),
  /** The newest version, which may still be processing (or have failed). */
  latest: versionSummarySchema,
  versionCount: z.number().int(),
  documentType: z.string().nullable(),
  /** Set for documents saved from a web link. */
  sourceUrl: z.string().nullable(),
  /** Marked as a favourite. */
  starred: z.boolean(),
  /** The spaces (folders) it is filed in. Empty means it sits in the library itself. */
  spaceIds: z.array(z.uuid()),
});
export type DocumentSummary = z.infer<typeof documentSummarySchema>;

export const documentDetailSchema = documentSummarySchema.extend({
  versions: z.array(versionSummarySchema),
  brief: documentBriefSchema.nullable(),
});
export type DocumentDetail = z.infer<typeof documentDetailSchema>;

export const documentListSchema = z.object({ documents: z.array(documentSummarySchema) });

export const uploadResultSchema = z.object({
  accepted: z.array(z.object({ documentId: z.uuid(), versionId: z.uuid(), filename: z.string() })),
  rejected: z.array(z.object({ filename: z.string(), reason: z.string() })),
});
export type UploadResult = z.infer<typeof uploadResultSchema>;

export const renameDocumentSchema = z.object({ title: z.string().trim().min(1).max(200) });

/** Rename and/or star a document. */
export const updateDocumentSchema = z
  .object({ title: z.string().trim().min(1).max(200), starred: z.boolean() })
  .partial()
  .refine((v) => v.title !== undefined || v.starred !== undefined, "Nothing to change.");
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;

/** Move documents into one space (out of any others), or back to the library with null. */
export const moveDocumentsSchema = z.object({
  documentIds: z.array(z.uuid()).min(1).max(50),
  spaceId: z.uuid().nullable(),
});
export type MoveDocumentsInput = z.infer<typeof moveDocumentsSchema>;
