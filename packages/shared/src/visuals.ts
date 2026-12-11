import { z } from "zod";

/**
 * Small infographics shown with answers and notes. Every item points at its evidence: a citation
 * marker in answers, a page in notes. Items whose figure can't be found in that evidence are
 * dropped on the server, so a chart can't show a number the document doesn't contain.
 */
export const VISUAL_TYPES = ["stats", "bar", "timeline", "steps"] as const;
export type VisualType = (typeof VISUAL_TYPES)[number];

export const visualItemSchema = z.object({
  /** What the item is ("Late fee", "Notice period", "Step 1: Apply"). */
  label: z.string(),
  /** The figure or date exactly as written in the source ("$75", "1 September 2026"). */
  display: z.string(),
  /** Bars only: the number parsed from `display` on the server. */
  value: z.number().nullable(),
  /** One short line of context, or null. */
  detail: z.string().nullable(),
  /** Answers: the [n] citation backing this item. */
  marker: z.number().int().nullable(),
  /** Notes: the page it comes from, when known. */
  page: z.number().int().nullable(),
});
export type VisualItem = z.infer<typeof visualItemSchema>;

export const visualSchema = z.object({
  type: z.enum(VISUAL_TYPES),
  title: z.string(),
  /** Bars: the shared unit ("USD", "days"), or null. */
  unit: z.string().nullable(),
  items: z.array(visualItemSchema),
});
export type Visual = z.infer<typeof visualSchema>;

/** Minimum items for a visual to be worth showing. */
export const VISUAL_MIN_ITEMS: Record<VisualType, number> = {
  stats: 2,
  bar: 2,
  timeline: 2,
  steps: 2,
};
export const VISUAL_MAX_ITEMS = 8;
