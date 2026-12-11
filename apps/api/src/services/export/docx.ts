import { type NoteDetail, nativeLanguageName, type Visual } from "@viq/shared";
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";

/**
 * Notes as a Word document. Word shapes every script itself (Hindi, Telugu, Tamil...), so the
 * file reads correctly in any of the supported languages. Complex scripts use Nirmala UI, which
 * ships with Windows and covers all ten Indian languages; other systems substitute a Noto font.
 */

const PRIMARY = "3355CC";
const MUTED = "5F6675";
const FONT = { ascii: "Calibri", hAnsi: "Calibri", cs: "Nirmala UI", eastAsia: "Calibri" };

const pageTag = (page: number | null) =>
  page ? [new TextRun({ text: `  p. ${page}`, color: MUTED, size: 18 })] : [];

const cell = (text: string, opts: { bold?: boolean; shade?: boolean; width?: number } = {}) =>
  new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.PERCENTAGE } : undefined,
    shading: opts.shade ? { type: ShadingType.CLEAR, fill: "EEF1FA", color: "auto" } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ children: [new TextRun({ text, bold: opts.bold })] })],
  });

function visualBlocks(v: Visual): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [
    new Paragraph({ text: v.title, heading: HeadingLevel.HEADING_3, spacing: { before: 240 } }),
  ];
  if (v.type === "steps" || v.type === "timeline") {
    v.items.forEach((it, i) => {
      out.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: v.type === "steps" ? `${i + 1}.  ` : `${it.display}  `,
              bold: true,
              color: PRIMARY,
            }),
            new TextRun({
              text: v.type === "steps" ? it.label : it.label,
              bold: v.type === "steps",
            }),
            ...(it.detail ? [new TextRun({ text: ` · ${it.detail}`, color: MUTED })] : []),
            ...pageTag(it.page),
          ],
        }),
      );
    });
    return out;
  }
  const max = Math.max(...v.items.map((it) => it.value ?? 0), 1);
  const rows = v.items.map(
    (it) =>
      new TableRow({
        children: [
          cell(it.label, { width: 40 }),
          cell(it.display, { bold: true, width: 20 }),
          v.type === "bar"
            ? cell("█".repeat(Math.max(1, Math.round(((it.value ?? 0) / max) * 20))), { width: 40 })
            : cell([it.detail, it.page ? `p. ${it.page}` : null].filter(Boolean).join(" · "), {
                width: 40,
              }),
        ],
      }),
  );
  out.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows,
    }),
  );
  if (v.unit)
    out.push(
      new Paragraph({
        children: [new TextRun({ text: `Unit: ${v.unit}`, color: MUTED, size: 18 })],
      }),
    );
  return out;
}

export async function noteToDocx(n: NoteDetail): Promise<Buffer> {
  const c = n.content;
  if (!c) throw new Error("note has no content");
  const children: (Paragraph | Table)[] = [
    new Paragraph({ text: c.title, heading: HeadingLevel.TITLE }),
    new Paragraph({
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: [
            `From "${n.documentTitle}"${n.versionNo ? ` (version ${n.versionNo})` : ""}`,
            nativeLanguageName(n.language),
            new Date(n.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" }),
          ].join(" · "),
          color: MUTED,
        }),
      ],
    }),
  ];
  if (c.overview) children.push(new Paragraph({ text: c.overview, spacing: { after: 200 } }));
  for (const v of c.visuals) children.push(...visualBlocks(v));
  for (const s of c.sections) {
    children.push(
      new Paragraph({ text: s.heading, heading: HeadingLevel.HEADING_2, spacing: { before: 280 } }),
    );
    for (const p of s.points)
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [new TextRun(p.text), ...pageTag(p.page)],
        }),
      );
  }
  if (c.keyTerms.length) {
    children.push(
      new Paragraph({
        text: "Key terms",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 280 },
      }),
    );
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: c.keyTerms.map(
          (t) =>
            new TableRow({
              children: [
                cell(t.term, { bold: true, shade: true, width: 30 }),
                cell(`${t.meaning}${t.page ? `  (p. ${t.page})` : ""}`, { width: 70 }),
              ],
            }),
        ),
      }),
    );
  }
  if (c.questions.length) {
    children.push(
      new Paragraph({
        text: "Test yourself",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 280 },
      }),
    );
    c.questions.forEach((q, i) => {
      children.push(
        new Paragraph({
          spacing: { before: 120 },
          children: [new TextRun({ text: `${i + 1}. ${q.question}`, bold: true })],
        }),
        new Paragraph({
          indent: { left: 360 },
          children: [new TextRun({ text: q.answer, color: MUTED }), ...pageTag(q.page)],
        }),
      );
    });
  }
  children.push(
    new Paragraph({
      spacing: { before: 400 },
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: "DDDDDD", space: 8 } },
      alignment: AlignmentType.LEFT,
      children: [
        new TextRun({
          text: `Written by ViralLens IQ from your document${c.partial ? " (a long document: selected parts were read)" : ""}. Check important details against the pages shown.`,
          color: MUTED,
          size: 18,
        }),
      ],
    }),
  );

  const doc = new Document({
    creator: "ViralLens IQ",
    title: c.title,
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{ children }],
  });
  return Packer.toBuffer(doc);
}
