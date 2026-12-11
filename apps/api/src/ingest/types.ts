/** Structural pieces a parser hands to the chunker. Pages are 1-based; null when unknown (DOCX). */
export type Block =
  | { kind: "heading"; text: string; level: number; page: number | null }
  | { kind: "text"; text: string; page: number | null }
  | { kind: "table"; rows: string[][]; page: number | null; pageEnd: number | null };

export type ParsedDocument = {
  blocks: Block[];
  pageCount: number | null;
  /** PDFs only: characters of real text per page (index 0 = page 1), to spot scanned pages. */
  charsPerPage?: number[];
};

/** An error whose message is safe and useful to show the user. */
export class IngestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IngestError";
  }
}
