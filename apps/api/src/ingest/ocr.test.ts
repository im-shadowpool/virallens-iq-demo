import { describe, expect, it } from "vitest";
import { detectFileType } from "./detect";
import { findScannedPages, markdownToBlocks } from "./ocr";

describe("OCR helpers", () => {
  it("treats pages with almost no text layer as scanned", () => {
    expect(findScannedPages([1200, 0, 12, 400])).toEqual([2, 3]);
  });

  it("turns transcribed Markdown into blocks stamped with the page", () => {
    const blocks = markdownToBlocks(
      "# किराया\n\nमासिक किराया ₹12,000 है।\n\n| Item | Fee |\n|---|---|\n| Late | ₹500 |",
      7,
    );
    expect(blocks.map((b) => [b.kind, b.page])).toEqual([
      ["heading", 7],
      ["text", 7],
      ["table", 7],
    ]);
    const table = blocks[2];
    expect(table?.kind === "table" && table.pageEnd).toBe(7);
  });
});

describe("image uploads", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
  const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
  it("accepts images whose bytes match the extension", () => {
    expect(detectFileType("scan.png", png)).toBe("image/png");
    expect(detectFileType("photo.JPG", jpeg)).toBe("image/jpeg");
    expect(detectFileType("page.webp", webp)).toBe("image/webp");
  });
  it("rejects renamed files", () => {
    expect(detectFileType("scan.png", jpeg)).toBeNull();
    expect(detectFileType("photo.jpg", new TextEncoder().encode("%PDF-1.7"))).toBeNull();
  });
});
