import { describe, expect, it } from "vitest";
import { normalizeForMatch, quoteInPassage, reconcileCitations } from "./verify";

describe("quoteInPassage", () => {
  const passage =
    "4. Late Payment\n\nIf rent is not received by the fifth business day, a late fee of $75 per day applies, capped at $600 per month.";

  it("accepts an exact quote, ignoring case, spacing and curly quotes", () => {
    expect(quoteInPassage("a late fee of $75 per day applies", passage)).toBe(true);
    expect(quoteInPassage("A LATE   FEE of $75\nper day", passage)).toBe(true);
    expect(quoteInPassage("\u201Ccapped at $600 per month\u201D", passage)).toBe(true);
    expect(quoteInPassage("the fifth business day's rent", "the fifth business days rent")).toBe(
      true,
    );
  });

  it("rejects paraphrases and changed numbers", () => {
    expect(quoteInPassage("a late fee of $50 per day applies", passage)).toBe(false);
    expect(quoteInPassage("capped at $6.00 per month", passage)).toBe(false);
    expect(quoteInPassage("late fees are capped monthly", passage)).toBe(false);
  });

  it("accepts ellipsis quotes only when every piece is present in order", () => {
    expect(quoteInPassage("If rent is not received ... capped at $600", passage)).toBe(true);
    expect(quoteInPassage("capped at $600 ... If rent is not received", passage)).toBe(false);
  });

  it("rejects quotes too short to prove anything", () => {
    expect(quoteInPassage("$75", passage)).toBe(false);
    expect(quoteInPassage("...", passage)).toBe(false);
  });

  it("matches table cells across pipes", () => {
    const table = "| City | Nightly cap |\n| --- | --- |\n| London | $320 |";
    expect(quoteInPassage("London | $320", table)).toBe(true);
    expect(quoteInPassage("London $320", table)).toBe(true);
  });

  it("normalises dashes", () => {
    expect(normalizeForMatch("1\u20133 March")).toBe("1-3 march");
  });
});

describe("reconcileCitations", () => {
  const passages: Record<number, string> = {
    1: "The deposit is $3,600, returned within 21 days.",
    2: "Pets are allowed with a $300 pet deposit.",
  };
  const text = (n: number) => passages[n];
  const N = 2;

  it("renumbers in reading order and verifies each quote", () => {
    const res = reconcileCitations(
      "A pet deposit is $300 [7]. The main deposit is $3,600 [3].",
      [
        { marker: 3, passage: 1, quote: "The deposit is $3,600" },
        { marker: 7, passage: 2, quote: "a $300 pet deposit" },
      ],
      text,
      N,
    );
    expect(res.text).toBe("A pet deposit is $300 [1]. The main deposit is $3,600 [2].");
    expect(res.citations.map((c) => [c.marker, c.passage, c.verified])).toEqual([
      [1, 2, true],
      [2, 1, true],
    ]);
  });

  it("drops markers without a citation and citations never used", () => {
    const res = reconcileCitations(
      "Deposit is $3,600 [1][9].",
      [
        { marker: 1, passage: 1, quote: "The deposit is $3,600" },
        { marker: 2, passage: 2, quote: "a $300 pet deposit" },
      ],
      text,
      N,
    );
    expect(res.text).toBe("Deposit is $3,600 [1].");
    expect(res.citations).toHaveLength(1);
  });

  it("drops citations pointing at passages that were never sent", () => {
    const res = reconcileCitations(
      "Made up [1].",
      [{ marker: 1, passage: 5, quote: "x".repeat(20) }],
      text,
      N,
    );
    expect(res.text).toBe("Made up.");
    expect(res.citations).toHaveLength(0);
  });

  it("re-points a quote the model filed under the wrong passage, and still verifies it", () => {
    const res = reconcileCitations(
      "Pet deposit is $300 [1].",
      [{ marker: 1, passage: 1, quote: "a $300 pet deposit" }],
      text,
      N,
    );
    expect(res.citations[0]).toMatchObject({ passage: 2, verified: true, repointed: true });
  });

  it("tells apart a punctuation slip from a quote that isn't there", () => {
    const res = reconcileCitations(
      "x [1] y [2]",
      [
        { marker: 1, passage: 1, quote: "deposit is $3600, returned" },
        { marker: 2, passage: 1, quote: "the deposit is refundable" },
      ],
      text,
      N,
    );
    expect(res.citations.map((c) => c.failure)).toEqual(["punctuation", "not-found"]);
  });

  it("splits grouped markers and flags a quote that is not in its passage", () => {
    const res = reconcileCitations(
      "Both deposits apply [1, 2].",
      [
        { marker: 1, passage: 1, quote: "The deposit is $3,600" },
        { marker: 2, passage: 2, quote: "pets cost $500 extra" },
      ],
      text,
      N,
    );
    expect(res.text).toBe("Both deposits apply [1][2].");
    expect(res.citations.map((c) => c.verified)).toEqual([true, false]);
  });
});
