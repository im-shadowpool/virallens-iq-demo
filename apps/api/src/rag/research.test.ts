import { describe, expect, it } from "vitest";
import { attachWebMarkers } from "./research";

describe("attachWebMarkers", () => {
  it("replaces cited spans with [wN] in reading order and dedupes sources", () => {
    const text =
      "The repo rate is 6% ([rbi.org.in](https://rbi.org.in/x)). It changed in December ([rbi.org.in](https://rbi.org.in/x)). Inflation is 4% ([news](https://example.com/n)).";
    const span = (s: string) => ({ start: text.indexOf(s), end: text.indexOf(s) + s.length });
    const a = span("([rbi.org.in](https://rbi.org.in/x))");
    const b = {
      start: text.lastIndexOf("([rbi.org.in](https://rbi.org.in/x))"),
      end: text.lastIndexOf("([rbi.org.in](https://rbi.org.in/x))") + 36,
    };
    const c = span("([news](https://example.com/n))");
    const out = attachWebMarkers(text, [
      {
        type: "url_citation",
        url: "https://example.com/n",
        title: "News",
        start_index: c.start,
        end_index: c.end,
      },
      {
        type: "url_citation",
        url: "https://rbi.org.in/x",
        title: "RBI",
        start_index: a.start,
        end_index: a.end,
      },
      {
        type: "url_citation",
        url: "https://rbi.org.in/x",
        title: "RBI",
        start_index: b.start,
        end_index: b.end,
      },
    ]);
    expect(out.text).toBe(
      "The repo rate is 6% [w1]. It changed in December [w1]. Inflation is 4% [w2].",
    );
    expect(out.sources).toEqual([
      { url: "https://rbi.org.in/x", title: "RBI" },
      { url: "https://example.com/n", title: "News" },
    ]);
  });

  it("ignores non-http links and strips leftover markdown links", () => {
    const out = attachWebMarkers("See [the site](https://a.example) now.", [
      { type: "url_citation", url: "javascript:alert(1)", start_index: 0, end_index: 3 },
    ]);
    expect(out.text).toBe("See the site now.");
    expect(out.sources).toEqual([]);
  });
});
