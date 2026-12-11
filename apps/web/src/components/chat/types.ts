import type { CitationView } from "@viq/shared";

/** What the source panel is showing: a citation from an answer, or a "closest passage". */
export type SourceSelection =
  | { kind: "citation"; messageId: string; citation: CitationView }
  | { kind: "passage"; chunkId: string };

export const selectionKey = (s: SourceSelection | null) =>
  !s ? null : s.kind === "citation" ? `${s.messageId}:${s.citation.marker}` : `p:${s.chunkId}`;
