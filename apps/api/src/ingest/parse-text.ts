import type { Block, ParsedDocument } from "./types";

const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_RULE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

/** Plain text and Markdown: #-headings, |pipe| tables, paragraphs split on blank lines. */
export function parseText(bytes: Uint8Array): ParsedDocument {
  const text = new TextDecoder("utf-8").decode(bytes).replace(/\r\n?/g, "\n");
  const lines = text.split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    const t = para.join(" ").replace(/\s+/g, " ").trim();
    if (t) blocks.push({ kind: "text", text: t, page: null });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      flush();
      blocks.push({
        kind: "heading",
        text: heading[2] ?? "",
        level: heading[1]?.length ?? 1,
        page: null,
      });
      continue;
    }
    if (TABLE_ROW.test(line)) {
      flush();
      const rows: string[][] = [];
      while (i < lines.length && TABLE_ROW.test(lines[i] ?? "")) {
        const row = lines[i] ?? "";
        if (!TABLE_RULE.test(row)) {
          rows.push(
            row
              .trim()
              .replace(/^\||\|$/g, "")
              .split("|")
              .map((c) => c.trim()),
          );
        }
        i++;
      }
      i--;
      const width = Math.max(...rows.map((r) => r.length));
      blocks.push({
        kind: "table",
        rows: rows.map((r) => [...r, ...Array(width - r.length).fill("")]),
        page: null,
        pageEnd: null,
      });
      continue;
    }
    if (!line.trim()) {
      flush();
      continue;
    }
    // Keep list items on their own lines.
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      flush();
      blocks.push({ kind: "text", text: line.trim(), page: null });
      continue;
    }
    para.push(line.trim());
  }
  flush();
  return { blocks, pageCount: null };
}
