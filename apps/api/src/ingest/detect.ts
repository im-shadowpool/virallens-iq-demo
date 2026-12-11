import { ACCEPTED_FILE_TYPES, type AcceptedMimeType } from "@viq/shared";

const EXT_TO_MIME = new Map<string, AcceptedMimeType>(
  (
    Object.entries(ACCEPTED_FILE_TYPES) as [AcceptedMimeType, { extensions: readonly string[] }][]
  ).flatMap(([mime, { extensions }]) => extensions.map((e) => [e, mime] as const)),
);

const startsWith = (bytes: Uint8Array, sig: number[]) => sig.every((b, i) => bytes[i] === b);

/**
 * Decides the real type from the bytes, not the browser's claim. The extension picks the
 * expected type and the content must agree, so a renamed executable can't sneak in as .pdf.
 */
export function detectFileType(filename: string, bytes: Uint8Array): AcceptedMimeType | null {
  const ext = filename.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
  const expected = EXT_TO_MIME.get(ext);
  if (!expected || bytes.length === 0) return null;
  if (expected === "application/pdf") {
    return startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]) ? expected : null; // %PDF-
  }
  if (expected.includes("wordprocessingml")) {
    // DOCX is a zip with a word/ folder inside.
    const head = new TextDecoder("latin1").decode(
      bytes.subarray(0, Math.min(bytes.length, 64 * 1024)),
    );
    return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) && head.includes("word/") ? expected : null;
  }
  // Text and Markdown: valid UTF-8 without NUL bytes.
  if (bytes.subarray(0, 8192).includes(0)) return null;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return expected;
  } catch {
    return null;
  }
}
