/**
 * Reads a zip's central directory (without unpacking anything) and returns the declared
 * uncompressed size of all entries. A DOCX is a zip, and a "zip bomb" of a few MB can inflate
 * to gigabytes, which would take down a 512 MB server. Returns null if the zip is malformed
 * or uses ZIP64 (sizes we can't read from the 32-bit fields), which Word files never need.
 */
export function zipUncompressedSize(bytes: Uint8Array): { total: number; entries: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const EOCD = 0x06054b50;
  const CEN = 0x02014b50;
  // End of central directory: 22 bytes + up to 65535 bytes of comment, at the end of the file.
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;
  const entries = view.getUint16(eocd + 10, true);
  const dirSize = view.getUint32(eocd + 12, true);
  const dirOffset = view.getUint32(eocd + 16, true);
  if (entries === 0xffff || dirOffset === 0xffffffff || dirOffset + dirSize > bytes.length)
    return null;

  let total = 0;
  let p = dirOffset;
  for (let n = 0; n < entries; n++) {
    if (p + 46 > bytes.length || view.getUint32(p, true) !== CEN) return null;
    const size = view.getUint32(p + 24, true);
    if (size === 0xffffffff) return null;
    total += size;
    p +=
      46 +
      view.getUint16(p + 28, true) +
      view.getUint16(p + 30, true) +
      view.getUint16(p + 32, true);
  }
  return { total, entries };
}

export const DOCX_MAX_UNCOMPRESSED = 100 * 1024 * 1024;
export const DOCX_MAX_ENTRIES = 5000;
