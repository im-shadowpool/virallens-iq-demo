/**
 * Citation checks that run AFTER generation. The model is asked to copy a short quote from the
 * passage behind every [n]; here we confirm the quote really is in that passage. A citation that
 * fails is marked unverified in the UI, and an answer with no verified citation becomes an
 * abstention. This is what makes "answers show their sources" checkable, not just claimed.
 */

/** Lowercase, unify quotes/dashes, drop table pipes and markdown emphasis, collapse spaces. */
export function normalizeForMatch(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[|*_`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const MIN_QUOTE_CHARS = 8;

/**
 * True when the quote appears word for word in the passage (after normalising). Quotes the
 * model shortened with "..." pass only if every piece is present, in order.
 */
export function quoteInPassage(quote: string, passage: string): boolean {
  const hay = normalizeForMatch(passage);
  const pieces = quote
    .split(/\.{3}|\u2026/)
    .map((p) => normalizeForMatch(p).replace(/^["'\s]+|["'\s]+$/g, ""))
    .filter((p) => p.length > 0);
  if (!pieces.length) return false;
  if (pieces.reduce((n, p) => n + p.length, 0) < MIN_QUOTE_CHARS) return false;
  let from = 0;
  for (const piece of pieces) {
    const at = hay.indexOf(piece, from);
    if (at === -1) return false;
    from = at + piece.length;
  }
  return true;
}

export type DraftCitation = { marker: number; passage: number; quote: string };
export type CheckedCitation = DraftCitation & { verified: boolean };

/**
 * Makes markers and citations agree:
 * - drops markers in the text that have no citation (or point at a passage we didn't send),
 * - drops citations the text never uses,
 * - renumbers markers 1..n in reading order, so the UI shows [1] [2] [3].
 */
export function reconcileCitations(
  answer: string,
  citations: DraftCitation[],
  passageText: (passage: number) => string | undefined,
): { text: string; citations: CheckedCitation[] } {
  const byMarker = new Map<number, DraftCitation>();
  for (const c of citations) {
    if (!byMarker.has(c.marker) && passageText(c.passage) !== undefined) byMarker.set(c.marker, c);
  }

  const renumber = new Map<number, number>();
  const ordered: CheckedCitation[] = [];
  // Accept [1], [1, 2] and [1][2]; rewrite each group as [a][b].
  const text = answer
    .replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, (_m, group: string) => {
      const out: string[] = [];
      for (const raw of group.split(",")) {
        const old = Number(raw.trim());
        const c = byMarker.get(old);
        if (!c) continue;
        let next = renumber.get(old);
        if (next === undefined) {
          next = ordered.length + 1;
          renumber.set(old, next);
          const passage = passageText(c.passage) ?? "";
          ordered.push({ ...c, marker: next, verified: quoteInPassage(c.quote, passage) });
        }
        out.push(`[${next}]`);
      }
      return out.join("");
    })
    .replace(/[ \t]+([.,;:!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  return { text, citations: ordered };
}
