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
  if (expected === "image/png") {
    return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ? expected : null;
  }
  if (expected === "image/jpeg") return startsWith(bytes, [0xff, 0xd8, 0xff]) ? expected : null;
  if (expected === "image/webp") {
    const riff = startsWith(bytes, [0x52, 0x49, 0x46, 0x46]); // RIFF
    const webp = [0x57, 0x45, 0x42, 0x50].every((b, i) => bytes[8 + i] === b); // WEBP
    return riff && webp ? expected : null;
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
