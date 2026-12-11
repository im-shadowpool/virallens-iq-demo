import { describe, expect, it } from "vitest";
import { buildExcerpt } from "./notes";

const chunk = (i: number, size: number) => ({
  heading: `Section ${i}`,
  content: `${"word ".repeat(size / 5)}`,
  pageStart: i + 1,
  pageEnd: i + 1,
});

describe("buildExcerpt", () => {
  it("keeps short documents whole, with page markers", () => {
    const out = buildExcerpt([chunk(0, 100), chunk(1, 100)]);
    expect(out.partial).toBe(false);
    expect(out.text).toContain("[p. 1] Section 0:");
    expect(out.text).toContain("[p. 2] Section 1:");
  });

  it("samples long documents evenly, keeping the opening and reading order", () => {
    const chunks = Array.from({ length: 400 }, (_, i) => chunk(i, 1500));
    const out = buildExcerpt(chunks);
    expect(out.partial).toBe(true);
    expect(out.text.length).toBeLessThanOrEqual(60_000);
    expect(out.text.startsWith("[p. 1]")).toBe(true);
    const pages = [...out.text.matchAll(/\[p\. (\d+)\]/g)].map((m) => Number(m[1]));
    expect(pages).toEqual([...pages].sort((a, b) => a - b));
    expect(Math.max(...pages)).toBeGreaterThan(300);
  });
});
