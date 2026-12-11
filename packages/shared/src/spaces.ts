import { z } from "zod";
import { conversationSummarySchema } from "./chat";

export const SPACE_NAME_MAX = 80;
export const SPACE_INSTRUCTIONS_MAX = 4000;

export const createSpaceSchema = z.object({
  name: z.string().trim().min(1).max(SPACE_NAME_MAX),
  instructions: z.string().trim().max(SPACE_INSTRUCTIONS_MAX).default(""),
});
export type CreateSpaceInput = z.input<typeof createSpaceSchema>;

export const updateSpaceSchema = z
  .object({
    name: z.string().trim().min(1).max(SPACE_NAME_MAX),
    instructions: z.string().trim().max(SPACE_INSTRUCTIONS_MAX),
  })
  .partial();

/** Add documents already in the library to a space, or take them out (they stay in the library). */
export const spaceDocumentsSchema = z.object({
  add: z.array(z.uuid()).max(50).default([]),
  remove: z.array(z.uuid()).max(50).default([]),
});

export const spaceSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  instructions: z.string(),
  documentCount: z.number().int(),
  updatedAt: z.iso.datetime(),
});
export type SpaceSummary = z.infer<typeof spaceSummarySchema>;

export const spaceDetailSchema = spaceSummarySchema.extend({
  documentIds: z.array(z.uuid()),
  conversations: z.array(conversationSummarySchema),
});
export type SpaceDetail = z.infer<typeof spaceDetailSchema>;

export const spaceSuggestionsSchema = z.object({
  questions: z.array(z.string()),
  /** True while documents are still processing: ask again later. */
  pending: z.boolean(),
});
export type SpaceSuggestions = z.infer<typeof spaceSuggestionsSchema>;

/** Save a web page as a document. Optionally add it to a space straight away. */
export const addLinkSchema = z.object({
  url: z
    .url({
      protocol: /^https?$/,
      hostname: z.regexes.domain,
      error: "Enter a full web address, like https://example.com/page.",
    })
    .max(2000, "That address is too long."),
  spaceId: z.uuid().optional(),
});
