/**
 * Finds where a citation quote sits inside a passage, using the same normalisation as the
 * server's check (case, curly quotes, dashes, table pipes, whitespace), and maps the match back
 * to positions in the original text so we can highlight it.
 */
function normalizeChar(ch: string): string {
  const c = ch.normalize("NFKC").toLowerCase();
  // Same rules as the server's check (apps/api/src/rag/verify.ts): quote marks are ignored.
  if (/['"\u2018\u2019\u201A\u201B\u2032\u201C\u201D\u201E\u201F\u2033]/.test(c)) return "";
  if (/[\u2010-\u2015\u2212]/.test(c)) return "-";
  if (/[|*_`\s]/.test(c)) return " ";
  return c;
}

function normalizeWithMap(text: string) {
  let out = "";
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const n = normalizeChar(text[i] as string);
    for (const ch of n) {
      if (ch === " " && (out.length === 0 || out.endsWith(" "))) continue;
      out += ch;
      map.push(i);
    }
  }
  return { out, map };
}

const normalize = (s: string) => normalizeWithMap(s).out.trim();

export type Range = { start: number; end: number };

export function findQuoteRanges(passage: string, quote: string): Range[] {
  const { out, map } = normalizeWithMap(passage);
  const pieces = quote
    .split(/\.{3}|\u2026/)
    .map((p) => normalize(p))
    .filter(Boolean);
  const ranges: Range[] = [];
  let from = 0;
  for (const piece of pieces) {
    const at = out.indexOf(piece, from);
    if (at === -1) return [];
    ranges.push({ start: map[at] as number, end: (map[at + piece.length - 1] as number) + 1 });
    from = at + piece.length;
  }
  return ranges;
}

/** For table passages: does this row belong to the quote? */
export function rowMatchesQuote(cells: string[], quote: string): boolean {
  const row = normalize(cells.join(" "));
  const q = normalize(quote);
  if (!row || !q) return false;
  return q.includes(row) || row.includes(q);
}

/** Splits a markdown table ("| a | b |" lines) into rows of cells, skipping the --- line. */
export function parseMarkdownTable(content: string): string[][] | null {
  const lines = content.split("\n").filter((l) => l.trim().startsWith("|"));
  if (lines.length < 2) return null;
  return lines
    .filter((l) => !/^\|\s*:?-{2,}/.test(l.trim()))
    .map((l) =>
      l
        .trim()
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((c) => c.trim()),
    );
}
