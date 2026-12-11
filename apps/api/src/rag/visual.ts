import {
  VISUAL_MAX_ITEMS,
  VISUAL_MIN_ITEMS,
  VISUAL_TYPES,
  type Visual,
  type VisualItem,
} from "@viq/shared";
import { z } from "zod";
import { normalizeForMatch } from "./verify";

/** What the model may propose (strict structured output: every field present, nullable). */
export const draftVisualSchema = z.object({
  type: z.enum(VISUAL_TYPES),
  title: z.string(),
  unit: z.string().nullable(),
  items: z.array(
    z.object({
      label: z.string(),
      display: z.string(),
      detail: z.string().nullable(),
      /** Answers: the citation marker; notes: the page number (null if unknown). */
      ref: z.number().int().nullable(),
    }),
  ),
});
export type DraftVisual = z.infer<typeof draftVisualSchema>;

const NUMBER = /\d[\d,]*(?:\.\d+)?/g;
const plainNumber = (s: string) => s.replace(/,/g, "");

/** Every number in `display` appears in `text` as a whole number (not inside a longer one). */
export function figuresInText(display: string, text: string): boolean {
  const numbers = display.match(NUMBER) ?? [];
  if (!numbers.length) return false;
  const hay = plainNumber(normalizeForMatch(text));
  return numbers.every((n) => {
    const needle = plainNumber(n);
    const re = new RegExp(`(?<![\\d.])${needle.replace(".", "\\.")}(?![\\d]|\\.\\d)`);
    return re.test(hay);
  });
}

/** The number a bar should show, read from the display text ("$1,250.50" -> 1250.5). */
export function barValue(display: string): number | null {
  const m = display.match(NUMBER);
  if (!m?.[0]) return null;
  const v = Number(plainNumber(m[0]));
  return Number.isFinite(v) && v >= 0 ? v : null;
}

/**
 * Keeps only items whose figures can be found in their evidence. `evidence(ref)` returns the
 * text an item points at (a verified passage for answers, the page text for notes), or null
 * when the reference is unusable. Returns null when too little survives to be worth drawing.
 */
export function checkVisual(
  draft: DraftVisual | null,
  evidence: (ref: number | null) => string | null,
  mapRef: (ref: number | null) => { marker: number | null; page: number | null },
): Visual | null {
  if (!draft) return null;
  const items: VisualItem[] = [];
  for (const it of draft.items.slice(0, VISUAL_MAX_ITEMS)) {
    const label = it.label.trim().slice(0, 80);
    const display = it.display.trim().slice(0, 60);
    if (!label || !display) continue;
    const text = evidence(it.ref);
    if (text === null) continue;
    if (draft.type === "stats" || draft.type === "bar") {
      if (!figuresInText(display, text)) continue;
    } else if (draft.type === "timeline") {
      // A date: its numbers must be there, or the whole phrase when it has no digits.
      const ok = /\d/.test(display)
        ? figuresInText(display, text)
        : normalizeForMatch(text).includes(normalizeForMatch(display));
      if (!ok) continue;
    }
    const value = draft.type === "bar" ? barValue(display) : null;
    if (draft.type === "bar" && value === null) continue;
    items.push({
      label,
      display,
      value,
      detail: it.detail?.trim().slice(0, 140) || null,
      ...mapRef(it.ref),
    });
  }
  if (items.length < VISUAL_MIN_ITEMS[draft.type]) return null;
  return {
    type: draft.type,
    title: draft.title.trim().slice(0, 100),
    unit: draft.unit?.trim().slice(0, 20) || null,
    items,
  };
}
