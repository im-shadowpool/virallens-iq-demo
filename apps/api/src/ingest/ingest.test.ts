import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { chunkBlocks, embeddingText, MAX_TOKENS } from "./chunk";
import { detectFileType } from "./detect";
import { parsePdf } from "./parse-pdf";
import { parseText } from "./parse-text";
import type { Block } from "./types";

const enc = (s: string) => new TextEncoder().encode(s);

describe("detectFileType", () => {
  it("trusts bytes, not the extension", () => {
    expect(detectFileType("a.pdf", enc("%PDF-1.7 ..."))).toBe("application/pdf");
    expect(detectFileType("evil.pdf", enc("MZ not a pdf"))).toBeNull();
    expect(detectFileType("notes.md", enc("# Hi"))).toBe("text/markdown");
    expect(detectFileType("bin.txt", new Uint8Array([0x68, 0x00, 0x69]))).toBeNull();
    expect(detectFileType("x.exe", enc("hello"))).toBeNull();
  });
});

describe("parseText", () => {
  it("reads headings, paragraphs and pipe tables", () => {
    const md =
      "# Lease\n\nIntro line one\nline two.\n\n## Fees\n\n| Day | Fee |\n|---|---|\n| 6+ | $50 |\n";
    const { blocks } = parseText(enc(md));
    expect(blocks).toEqual([
      { kind: "heading", text: "Lease", level: 1, page: null },
      { kind: "text", text: "Intro line one line two.", page: null },
      { kind: "heading", text: "Fees", level: 2, page: null },
      {
        kind: "table",
        rows: [
          ["Day", "Fee"],
          ["6+", "$50"],
        ],
        page: null,
        pageEnd: null,
      },
    ]);
  });
});

describe("chunkBlocks", () => {
  it("attaches the heading trail and never crosses a heading", () => {
    const blocks: Block[] = [
      { kind: "heading", text: "Lease", level: 1, page: 1 },
      { kind: "heading", text: "4. Rent", level: 2, page: 2 },
      { kind: "text", text: "Rent is due on the first.", page: 2 },
      { kind: "heading", text: "5. Pets", level: 2, page: 3 },
      { kind: "text", text: "No pets allowed.", page: 3 },
    ];
    const chunks = chunkBlocks(blocks);
    expect(chunks.map((c) => [c.heading, c.content, c.pageStart])).toEqual([
      ["Lease › 4. Rent", "Rent is due on the first.", 2],
      ["Lease › 5. Pets", "No pets allowed.", 3],
    ]);
    const first = chunks[0];
    expect(first && embeddingText(first)).toBe("Lease › 4. Rent\n\nRent is due on the first.");
  });

  it("keeps long text under the token limit and overlaps neighbours", () => {
    const sentences = Array.from(
      { length: 80 },
      (_, i) => `Sentence number ${i} talks about clause ${i}.`,
    );
    const chunks = chunkBlocks([{ kind: "text", text: sentences.join(" "), page: 1 }]);
    expect(chunks.length).toBeGreaterThan(2);
    for (const c of chunks) expect(c.tokenCount).toBeLessThanOrEqual(MAX_TOKENS);
    const lastSentenceOfFirst =
      chunks[0]?.content.match(/Sentence number \d+ [^.]+\.$/)?.[0] ?? "x";
    expect(chunks[1]?.content).toContain(lastSentenceOfFirst);
  });

  it("splits big tables by rows and repeats the header in every piece", () => {
    const rows = [
      ["Item", "Amount", "Notes"],
      ...Array.from({ length: 120 }, (_, i) => [`Row ${i}`, `$${i}`, "some note text here"]),
    ];
    const chunks = chunkBlocks([{ kind: "table", rows, page: 4, pageEnd: 6 }]);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) {
      expect(c.kind).toBe("table");
      expect(c.content.startsWith("| Item | Amount | Notes |\n| --- | --- | --- |")).toBe(true);
      expect(c.tokenCount).toBeLessThanOrEqual(MAX_TOKENS);
      expect([c.pageStart, c.pageEnd]).toEqual([4, 6]);
    }
  });
});

/** A 3-page PDF with a title-size heading, a 3-column table and a running header/footer. */
async function samplePdf() {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (let p = 1; p <= 3; p++) {
    const page = pdf.addPage([612, 792]);
    page.drawText("ACME Lease Agreement - Confidential", { x: 72, y: 760, size: 9, font });
    if (p === 1) {
      page.drawText("Rent and Fees", { x: 72, y: 700, size: 20, font });
      page.drawText("The tenant pays rent monthly. Late payment incurs a fee", {
        x: 72,
        y: 660,
        size: 11,
        font,
      });
      page.drawText("as shown in the table below.", { x: 72, y: 646, size: 11, font });
      const table = [
        ["Days late", "Fee", "Cap"],
        ["1-5", "$0", "$0"],
        ["6 or more", "$50 per day", "$500"],
      ];
      table.forEach((row, r) => {
        row.forEach((cell, c) => {
          page.drawText(cell, { x: 72 + c * 150, y: 600 - r * 18, size: 11, font });
        });
      });
    } else {
      page.drawText(`Section ${p} body text explains the rules for page ${p}.`, {
        x: 72,
        y: 700,
        size: 11,
        font,
      });
    }
    page.drawText(`Page ${p} of 3`, { x: 280, y: 40, size: 9, font });
  }
  return pdf.save();
}

describe("parsePdf", () => {
  it("finds headings by size, rebuilds tables, keeps pages, drops running headers/footers", async () => {
    const { blocks, pageCount } = await parsePdf(await samplePdf(), 500);
    expect(pageCount).toBe(3);
    expect(blocks[0]).toEqual({ kind: "heading", text: "Rent and Fees", level: 1, page: 1 });
    expect(blocks).toContainEqual({
      kind: "text",
      text: "The tenant pays rent monthly. Late payment incurs a fee as shown in the table below.",
      page: 1,
    });
    expect(blocks).toContainEqual({
      kind: "table",
      rows: [
        ["Days late", "Fee", "Cap"],
        ["1-5", "$0", "$0"],
        ["6 or more", "$50 per day", "$500"],
      ],
      page: 1,
      pageEnd: 1,
    });
    const all = JSON.stringify(blocks);
    expect(all).not.toContain("Confidential");
    expect(all).not.toContain("of 3");
    const section3 = blocks.find((b) => b.kind === "text" && b.text.startsWith("Section 3"));
    expect(section3?.page).toBe(3);
  });

  it("refuses PDFs over the page limit with a clear message", async () => {
    await expect(parsePdf(await samplePdf(), 2)).rejects.toThrow("The limit is 2");
  });
});
