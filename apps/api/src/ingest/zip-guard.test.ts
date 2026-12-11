import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { zipUncompressedSize } from "./zip-guard";

/** Builds a stored (uncompressed) zip whose central directory claims the given sizes. */
function fakeZip(entries: { name: string; size: number }[]) {
  const enc = new TextEncoder();
  const central: number[] = [];
  for (const e of entries) {
    const name = enc.encode(e.name);
    const h = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x02014b50, true);
    h.setUint32(24, e.size, true);
    h.setUint16(28, name.length, true);
    central.push(...new Uint8Array(h.buffer), ...name);
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, central.length, true);
  end.setUint32(16, 4, true);
  return new Uint8Array([0x50, 0x4b, 0x03, 0x04, ...central, ...new Uint8Array(end.buffer)]);
}

describe("zipUncompressedSize", () => {
  it("sums the declared sizes without unpacking", () => {
    const res = zipUncompressedSize(
      fakeZip([
        { name: "word/document.xml", size: 1000 },
        { name: "a", size: 24 },
      ]),
    );
    expect(res).toEqual({ total: 1024, entries: 2 });
  });

  it("reports a bomb's huge declared size so we can refuse it", () => {
    const res = zipUncompressedSize(
      fakeZip(Array.from({ length: 3 }, (_, i) => ({ name: `f${i}`, size: 4_000_000_000 }))),
    );
    expect(res?.total).toBeGreaterThan(100 * 1024 * 1024);
  });

  it("returns null for something that isn't a zip", async () => {
    const pdf = await (await PDFDocument.create()).save();
    expect(zipUncompressedSize(pdf)).toBeNull();
    expect(zipUncompressedSize(new Uint8Array(10))).toBeNull();
  });
});
