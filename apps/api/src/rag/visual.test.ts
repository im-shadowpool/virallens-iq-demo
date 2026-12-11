import { describe, expect, it } from "vitest";
import { barValue, checkVisual, type DraftVisual, figuresInText } from "./visual";

const passage =
  "The late fee is $75 per month, capped at $600 a year. Notice: 30 days. Starts 1 September 2026.";

describe("figuresInText", () => {
  it("finds figures as whole numbers, ignoring thousands separators", () => {
    expect(figuresInText("$75", passage)).toBe(true);
    expect(figuresInText("$600", passage)).toBe(true);
    expect(figuresInText("1 September 2026", passage)).toBe(true);
    expect(figuresInText("1,250", "a total of 1250 units")).toBe(true);
  });
  it("rejects invented or partial numbers", () => {
    expect(figuresInText("$7", passage)).toBe(false);
    expect(figuresInText("$750", passage)).toBe(false);
    expect(figuresInText("45 days", passage)).toBe(false);
    expect(figuresInText("no digits", passage)).toBe(false);
  });
});

describe("barValue", () => {
  it("parses the first number", () => {
    expect(barValue("$1,250.50")).toBe(1250.5);
    expect(barValue("30 days")).toBe(30);
    expect(barValue("none")).toBeNull();
  });
});

describe("checkVisual", () => {
  const draft = (
    type: DraftVisual["type"],
    items: [string, string, number | null][],
  ): DraftVisual => ({
    type,
    title: "Fees",
    unit: "USD",
    items: items.map(([label, display, ref]) => ({ label, display, detail: null, ref })),
  });
  const evidence = (ref: number | null) => (ref === 1 ? passage : null);
  const mapRef = (ref: number | null) => ({ marker: ref, page: null });

  it("keeps items whose figures are in their evidence and computes bar values", () => {
    const v = checkVisual(
      draft("bar", [
        ["Monthly", "$75", 1],
        ["Yearly cap", "$600", 1],
      ]),
      evidence,
      mapRef,
    );
    expect(v?.items.map((i) => [i.label, i.value, i.marker])).toEqual([
      ["Monthly", 75, 1],
      ["Yearly cap", 600, 1],
    ]);
  });

  it("drops invented figures and items without usable evidence, then the visual if too few remain", () => {
    const v = checkVisual(
      draft("stats", [
        ["Fee", "$75", 1],
        ["Deposit", "$9,999", 1],
        ["Other", "$600", 2],
      ]),
      evidence,
      mapRef,
    );
    expect(v).toBeNull();
  });

  it("steps need evidence but no figures", () => {
    const v = checkVisual(
      draft("steps", [
        ["Apply", "Send the form", 1],
        ["Wait", "Get a reply", 1],
      ]),
      evidence,
      mapRef,
    );
    expect(v?.items).toHaveLength(2);
  });
});
