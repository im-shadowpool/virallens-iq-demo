import { extractTextItems, getDocumentProxy } from "unpdf";
import { type Block, IngestError, type ParsedDocument } from "./types";

/** The subset of a positioned text run we use. y grows upwards (PDF coordinates). */
export type TextItem = { str: string; x: number; y: number; width: number; fontSize: number };

export type Line = { page: number; y: number; fontSize: number; cells: string[] };

const round = (n: number) => Math.round(n * 2) / 2;

/**
 * Turns positioned text runs into lines, and lines into cells where a horizontal gap is wide
 * enough to be a column break rather than a word space.
 */
export function buildLines(items: TextItem[], page: number): Line[] {
  const runs = items.filter((i) => i.str.trim().length > 0).sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: TextItem[][] = [];
  for (const item of runs) {
    const row = rows.at(-1);
    const anchor = row?.[0];
    if (row && anchor && Math.abs(anchor.y - item.y) <= Math.max(2, anchor.fontSize * 0.45)) {
      row.push(item);
    } else {
      rows.push([item]);
    }
  }

  return rows.map((row) => {
    row.sort((a, b) => a.x - b.x);
    const fontSize = round(Math.max(...row.map((i) => i.fontSize)));
    const cells: string[] = [];
    let current = "";
    let prevEnd: number | null = null;
    for (const item of row) {
      const gap = prevEnd === null ? 0 : item.x - prevEnd;
      if (prevEnd !== null && gap > Math.max(fontSize * 1.6, 10)) {
        cells.push(current.trim());
        current = item.str;
      } else {
        const needsSpace =
          prevEnd !== null &&
          gap > fontSize * 0.12 &&
          !current.endsWith(" ") &&
          !item.str.startsWith(" ");
        current += (needsSpace ? " " : "") + item.str;
      }
      prevEnd = item.x + item.width;
    }
    cells.push(current.trim());
    return { page, y: row[0]?.y ?? 0, fontSize, cells: cells.filter(Boolean) };
  });
}

const lineText = (l: Line) => l.cells.join(" ");
const normalise = (s: string) => s.toLowerCase().replace(/\d+/g, "#").replace(/\s+/g, " ").trim();

/** Running headers/footers (titles, "Page 3 of 40") repeat on most pages; they are noise. */
export function stripRepeatedMargins(pages: Line[][]): Line[][] {
  if (pages.length < 2) return pages;
  const counts = new Map<string, number>();
  for (const lines of pages) {
    const margin = new Set(
      [...lines.slice(0, 2), ...lines.slice(-2)].map((l) => normalise(lineText(l))),
    );
    for (const key of margin) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  // Short documents: the line must be on every page. Longer ones: on at least half of them.
  const threshold = pages.length < 4 ? pages.length : Math.max(3, Math.ceil(pages.length * 0.5));
  const repeated = new Set([...counts].filter(([, n]) => n >= threshold).map(([k]) => k));
  return pages.map((lines) =>
    lines.filter((l, i) => {
      const inMargin = i < 2 || i >= lines.length - 2;
      return !(inMargin && repeated.has(normalise(lineText(l))));
    }),
  );
}

/** A line looks like a table row: 3+ columns, or 2 short columns (key/value tables). */
function isRowLike(l: Line) {
  if (l.cells.length >= 3) return true;
  return l.cells.length === 2 && l.cells.every((c) => c.length <= 40);
}

const NUMBERED_HEADING = /^(\d+(\.\d+)*)\.?\s+\S/;

/** Converts lines from all pages into headings, paragraphs and tables. */
export function linesToBlocks(pages: Line[][]): Block[] {
  const all = pages.flat();
  if (all.length === 0) return [];

  // Body size = the size most characters are set in.
  const weight = new Map<number, number>();
  for (const l of all) weight.set(l.fontSize, (weight.get(l.fontSize) ?? 0) + lineText(l).length);
  const body = [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10;
  const headingSizes = [
    ...new Set(all.map((l) => l.fontSize).filter((s) => s >= body * 1.15)),
  ].sort((a, b) => b - a);

  const blocks: Block[] = [];
  let para: { text: string; page: number } | null = null;
  let prev: Line | null = null;
  const flushPara = () => {
    if (para?.text.trim()) blocks.push({ kind: "text", text: para.text.trim(), page: para.page });
    para = null;
  };

  for (let i = 0; i < all.length; i++) {
    const line = all[i] as Line;
    const text = lineText(line);

    // Tables: a run of 2+ row-like lines with a similar number of columns.
    if (isRowLike(line)) {
      const run: Line[] = [line];
      let j = i + 1;
      while (j < all.length) {
        const next = all[j] as Line;
        if (!isRowLike(next) || Math.abs(next.cells.length - line.cells.length) > 1) break;
        run.push(next);
        j++;
      }
      if (run.length >= 2) {
        flushPara();
        const width = Math.max(...run.map((r) => r.cells.length));
        const rows = run.map((r) => [...r.cells, ...Array(width - r.cells.length).fill("")]);
        const last = blocks.at(-1);
        // A table that continues on the next page joins the previous part.
        if (
          last?.kind === "table" &&
          last.rows[0]?.length === width &&
          prev &&
          line.page === (last.pageEnd ?? last.page ?? 0) + 1
        ) {
          last.rows.push(...rows);
          last.pageEnd = line.page;
        } else {
          blocks.push({
            kind: "table",
            rows,
            page: line.page,
            pageEnd: run.at(-1)?.page ?? line.page,
          });
        }
        prev = run.at(-1) ?? line;
        i = j - 1;
        continue;
      }
    }

    const short = text.length <= 120 && !/[.;:,]$/.test(text);
    const sizeLevel = headingSizes.indexOf(line.fontSize);
    if (short && line.cells.length === 1 && sizeLevel >= 0) {
      flushPara();
      blocks.push({ kind: "heading", text, level: Math.min(sizeLevel + 1, 3), page: line.page });
      prev = line;
      continue;
    }
    const numbered = NUMBERED_HEADING.exec(text);
    if (
      numbered &&
      short &&
      text.length <= 80 &&
      line.cells.length === 1 &&
      /[A-Za-z]/.test(text)
    ) {
      flushPara();
      const depth = (numbered[1]?.split(".").length ?? 1) + headingSizes.length;
      blocks.push({ kind: "heading", text, level: Math.min(depth, 4), page: line.page });
      prev = line;
      continue;
    }

    // Paragraph text: break on a new page or a visible vertical gap.
    const gap = prev && prev.page === line.page ? prev.y - line.y : Number.POSITIVE_INFINITY;
    if (para && (gap > line.fontSize * 1.9 || prev?.page !== line.page)) flushPara();
    if (para) {
      para.text = para.text.endsWith("-") ? para.text.slice(0, -1) + text : `${para.text} ${text}`;
    } else {
      para = { text, page: line.page };
    }
    prev = line;
  }
  flushPara();
  return blocks;
}

export async function parsePdf(bytes: Uint8Array, maxPages: number): Promise<ParsedDocument> {
  let pdf: Awaited<ReturnType<typeof getDocumentProxy>>;
  try {
    pdf = await getDocumentProxy(new Uint8Array(bytes));
  } catch {
    throw new IngestError("This PDF couldn't be opened. It may be damaged or password protected.");
  }
  if (pdf.numPages > maxPages) {
    throw new IngestError(`This PDF has ${pdf.numPages} pages. The limit is ${maxPages}.`);
  }
  const { items } = await extractTextItems(pdf);
  const pages = items.map((pageItems, i) => buildLines(pageItems, i + 1));
  const charsPerPage = items.map((pageItems) =>
    pageItems.reduce((n, it) => n + it.str.replace(/\s+/g, "").length, 0),
  );
  const blocks = linesToBlocks(stripRepeatedMargins(pages));
  return { blocks, pageCount: pdf.numPages, charsPerPage };
}
