import mammoth from "mammoth";
import { type HTMLElement, parse } from "node-html-parser";
import { type Block, IngestError, type ParsedDocument } from "./types";

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

/** Word files carry real structure (headings, tables), so we read it rather than guess. */
export async function parseDocx(bytes: Uint8Array): Promise<ParsedDocument> {
  let html: string;
  try {
    ({ value: html } = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) }));
  } catch {
    throw new IngestError("This Word file couldn't be opened. It may be damaged.");
  }
  const blocks: Block[] = [];
  const walk = (nodes: HTMLElement[]) => {
    for (const el of nodes) {
      const tag = el.tagName?.toLowerCase();
      if (!tag) continue;
      const heading = /^h([1-6])$/.exec(tag);
      if (heading) {
        const text = clean(el.text);
        if (text) blocks.push({ kind: "heading", text, level: Number(heading[1]), page: null });
      } else if (tag === "p") {
        const text = clean(el.text);
        if (text) blocks.push({ kind: "text", text, page: null });
      } else if (tag === "ul" || tag === "ol") {
        const items = el.querySelectorAll("li").map((li) => `- ${clean(li.text)}`);
        if (items.length) blocks.push({ kind: "text", text: items.join("\n"), page: null });
      } else if (tag === "table") {
        const rows = el
          .querySelectorAll("tr")
          .map((tr) => tr.querySelectorAll("th,td").map((c) => clean(c.text)))
          .filter((r) => r.some(Boolean));
        if (rows.length) {
          const width = Math.max(...rows.map((r) => r.length));
          blocks.push({
            kind: "table",
            rows: rows.map((r) => [...r, ...Array(width - r.length).fill("")]),
            page: null,
            pageEnd: null,
          });
        }
      } else {
        walk(el.childNodes as HTMLElement[]);
      }
    }
  };
  walk(parse(html).childNodes as HTMLElement[]);
  return { blocks, pageCount: null };
}
