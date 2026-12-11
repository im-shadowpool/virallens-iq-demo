import { z } from "zod";
import { languageSchema } from "./languages";
import { visualSchema } from "./visuals";

/** Kinds of notes that can be generated from a document. */
export const NOTE_KINDS = ["notes", "summary", "study", "visual"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

export const NOTE_KIND_INFO: Record<NoteKind, { label: string; description: string }> = {
  notes: {
    label: "Short notes",
    description: "The main points of each section, as tight bullet notes.",
  },
  summary: {
    label: "One-page summary",
    description: "An overview, the key points and the figures that matter.",
  },
  study: {
    label: "Study guide",
    description: "Key terms explained, plus questions to test yourself.",
  },
  visual: {
    label: "Visual summary",
    description: "An infographic: headline figures, timeline and process steps.",
  },
};

export const NOTE_STATUSES = ["generating", "ready", "failed"] as const;

const pageRef = z.number().int().nullable();

export const noteContentSchema = z.object({
  title: z.string(),
  overview: z.string(),
  sections: z.array(
    z.object({
      heading: z.string(),
      points: z.array(z.object({ text: z.string(), page: pageRef })),
    }),
  ),
  keyTerms: z.array(z.object({ term: z.string(), meaning: z.string(), page: pageRef })),
  questions: z.array(z.object({ question: z.string(), answer: z.string(), page: pageRef })),
  visuals: z.array(visualSchema),
  /** True when the document was longer than what fits in one pass and parts were sampled. */
  partial: z.boolean(),
});
export type NoteContent = z.infer<typeof noteContentSchema>;

export const noteSummarySchema = z.object({
  id: z.uuid(),
  documentId: z.uuid(),
  documentTitle: z.string(),
  /** The version the notes were made from, and whether a newer one has replaced it since. */
  versionNo: z.number().int().nullable(),
  outdated: z.boolean(),
  kind: z.enum(NOTE_KINDS),
  language: languageSchema,
  title: z.string(),
  status: z.enum(NOTE_STATUSES),
  error: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type NoteSummary = z.infer<typeof noteSummarySchema>;

export const noteDetailSchema = noteSummarySchema.extend({ content: noteContentSchema.nullable() });
export type NoteDetail = z.infer<typeof noteDetailSchema>;

export const createNoteSchema = z.object({
  documentId: z.uuid(),
  kind: z.enum(NOTE_KINDS),
  language: languageSchema.default("en"),
});
export type CreateNoteInput = z.input<typeof createNoteSchema>;
