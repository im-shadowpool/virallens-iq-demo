import type { Block } from "./types";

export type ChunkDraft = {
  kind: "text" | "table";
  heading: string | null;
  content: string;
  pageStart: number | null;
  pageEnd: number | null;
  tokenCount: number;
};

/** ~4 characters per token for English. Close enough for sizing; never used for billing. */
export const estimateTokens = (s: string) => Math.ceil(s.length / 4);

/** bge-small reads at most 512 tokens; leave room for the heading trail. */
export const TARGET_TOKENS = 320;
export const MAX_TOKENS = 440;
const OVERLAP_TOKENS = 50;
const MIN_TOKENS = 40;

function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?\n]+(?:[.!?]+["')\]]*\s*|\n+|$)/g) ?? [text];
  const out: string[] = [];
  for (const part of parts) {
    const p = part.trim();
    if (!p) continue;
    // A "sentence" longer than the max (e.g. a giant run-on list) is cut on words.
    if (estimateTokens(p) <= MAX_TOKENS) {
      out.push(p);
      continue;
    }
    const words = p.split(/\s+/);
    let cur: string[] = [];
    for (const w of words) {
      if (estimateTokens([...cur, w].join(" ")) > TARGET_TOKENS && cur.length) {
        out.push(cur.join(" "));
        cur = [];
      }
      cur.push(w);
    }
    if (cur.length) out.push(cur.join(" "));
  }
  return out;
}

const tableRow = (cells: string[]) => `| ${cells.map((c) => c.replace(/\|/g, "/")).join(" | ")} |`;

/** Markdown table. The header row is repeated in every piece so no row loses its column names. */
function tableChunks(rows: string[][]): string[] {
  const [header, ...body] = rows;
  if (!header) return [];
  const head = [tableRow(header), tableRow(header.map(() => "---"))].join("\n");
  if (body.length === 0) return [head];
  const pieces: string[] = [];
  let cur: string[] = [];
  for (const row of body) {
    const line = tableRow(row);
    if (cur.length && estimateTokens([head, ...cur, line].join("\n")) > MAX_TOKENS) {
      pieces.push([head, ...cur].join("\n"));
      cur = [];
    }
    cur.push(line);
  }
  if (cur.length) pieces.push([head, ...cur].join("\n"));
  return pieces;
}

/**
 * Structure-aware chunking: chunks never cross a heading, each carries its heading trail
 * ("Lease › 4. Rent › 4.2 Late fees"), tables are their own chunks, and consecutive text
 * chunks share a small overlap so a fact split across the boundary is still findable.
 */
export function chunkBlocks(blocks: Block[]): ChunkDraft[] {
  const chunks: ChunkDraft[] = [];
  const trail: string[] = [];
  let buf: { text: string; page: number | null }[] = [];

  const heading = () => (trail.filter(Boolean).length ? trail.filter(Boolean).join(" › ") : null);
  const pages = (items: { page: number | null }[]) => {
    const ps = items.map((i) => i.page).filter((p): p is number => p !== null);
    return ps.length
      ? { pageStart: Math.min(...ps), pageEnd: Math.max(...ps) }
      : { pageStart: null, pageEnd: null };
  };
  const emitText = () => {
    if (!buf.length) return;
    const content = buf.map((b) => b.text).join(" ");
    chunks.push({
      kind: "text",
      heading: heading(),
      content,
      ...pages(buf),
      tokenCount: estimateTokens(content),
    });
  };
  const flush = (withOverlap: boolean) => {
    emitText();
    if (!withOverlap) {
      buf = [];
      return;
    }
    // Carry the tail of this chunk into the next one.
    const carry: typeof buf = [];
    for (let i = buf.length - 1; i >= 0; i--) {
      const piece = buf[i];
      if (!piece) break;
      if (estimateTokens([piece, ...carry].map((b) => b.text).join(" ")) > OVERLAP_TOKENS) break;
      carry.unshift(piece);
    }
    buf = carry.length === buf.length ? [] : carry;
  };

  for (const block of blocks) {
    if (block.kind === "heading") {
      flush(false);
      trail.length = Math.max(0, block.level - 1);
      trail[block.level - 1] = block.text;
      continue;
    }
    if (block.kind === "table") {
      flush(false);
      for (const content of tableChunks(block.rows)) {
        chunks.push({
          kind: "table",
          heading: heading(),
          content,
          pageStart: block.page,
          pageEnd: block.pageEnd ?? block.page,
          tokenCount: estimateTokens(content),
        });
      }
      continue;
    }
    for (const sentence of splitSentences(block.text)) {
      const next = [...buf, { text: sentence, page: block.page }];
      if (buf.length && estimateTokens(next.map((b) => b.text).join(" ")) > TARGET_TOKENS) {
        flush(true);
      }
      buf.push({ text: sentence, page: block.page });
    }
  }
  flush(false);

  // Fold tiny text chunks into the previous chunk under the same heading.
  const merged: ChunkDraft[] = [];
  for (const c of chunks) {
    const last = merged.at(-1);
    if (
      last &&
      c.kind === "text" &&
      last.kind === "text" &&
      c.tokenCount < MIN_TOKENS &&
      last.heading === c.heading &&
      last.tokenCount + c.tokenCount <= MAX_TOKENS
    ) {
      last.content = `${last.content} ${c.content}`;
      last.tokenCount = estimateTokens(last.content);
      last.pageStart = last.pageStart ?? c.pageStart;
      last.pageEnd = c.pageEnd ?? last.pageEnd;
      continue;
    }
    merged.push({ ...c });
  }
  return merged;
}

/** What gets embedded: the heading trail helps a passage match questions about its section. */
export const embeddingText = (c: Pick<ChunkDraft, "heading" | "content">) =>
  c.heading ? `${c.heading}\n\n${c.content}` : c.content;
