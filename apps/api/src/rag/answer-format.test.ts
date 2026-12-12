import { isAskableFollowUp, tidyParagraphs } from "@viq/shared";
import { describe, expect, it } from "vitest";
import { readPartialAnswer } from "./partial-answer";

describe("tidyParagraphs", () => {
  const long = [
    "You get 8 days of paid sick leave per year.[1]",
    "Unused days carry over for one year only.[1]",
    "A doctor's note is needed after 3 days in a row.[2]",
    "Sick leave can't be taken during your notice period.[2]",
    "Part-time staff get the same days, paid pro rata to their hours.[3]",
    "Ask your manager first and log the days in the HR portal by Friday of the same week.[3]",
    "Leave taken without approval is unpaid and is noted on your record.[4]",
  ].join(" ");

  it("splits one long block into short paragraphs at cited sentence ends", () => {
    const out = tidyParagraphs(long);
    const paragraphs = out.split("\n\n");
    expect(paragraphs.length).toBeGreaterThan(1);
    // Two or three sentences each; a short last sentence may join the one before.
    for (const p of paragraphs) expect(p.match(/\[\d\]/g)?.length ?? 0).toBeLessThanOrEqual(4);
    // Only whitespace changed.
    expect(out.replace(/\s+/g, " ")).toBe(long);
  });

  it("does not split at abbreviations without a citation", () => {
    const text = `${"The B. Tech. Project Work is done in the final year under a guide. ".repeat(8)}Done.[1]`;
    expect(tidyParagraphs(text)).toBe(text);
  });

  it("leaves short paragraphs, lists and tables alone", () => {
    expect(tidyParagraphs("Short answer.[1] More.[2]")).toBe("Short answer.[1] More.[2]");
    const list = "Categories:[1]\n\n- BS: Basic Sciences[1]\n- ES: Engineering Sciences[1]";
    expect(tidyParagraphs(list)).toBe(list);
  });

  it("handles the marker-before-full-stop style", () => {
    const text = Array.from(
      { length: 8 },
      (_, i) => `Sentence number ${i + 1} explains one more rule about leave in detail [${i + 1}].`,
    ).join(" ");
    expect(tidyParagraphs(text).split("\n\n").length).toBeGreaterThan(1);
  });
});

describe("isAskableFollowUp", () => {
  it("drops offers from the assistant", () => {
    expect(isAskableFollowUp("Do you want the course codes too?")).toBe(false);
    expect(isAskableFollowUp("Would you like the categories by branch?")).toBe(false);
    expect(isAskableFollowUp("Shall I list the electives?")).toBe(false);
    expect(isAskableFollowUp("Should I show the induction programme details?")).toBe(false);
  });

  it("keeps questions in the user's voice", () => {
    expect(isAskableFollowUp("What are the course codes for each category?")).toBe(true);
    expect(isAskableFollowUp("Can I change my branch after the first year?")).toBe(true);
    expect(isAskableFollowUp("Should I register before the semester starts?")).toBe(true);
    expect(isAskableFollowUp("How long is the induction programme?")).toBe(true);
  });
});

describe("readPartialAnswer", () => {
  const full = JSON.stringify({
    status: "answered",
    answer: 'Line one "quoted".[1]\n\n- item é\u{1F600}[2]',
    citations: [],
  });

  it("reads the answer text from every prefix of the reply, growing as it arrives", () => {
    let previous = "";
    for (let i = 1; i <= full.length; i++) {
      const { answer } = readPartialAnswer(full.slice(0, i));
      expect(answer.startsWith(previous)).toBe(true);
      previous = answer;
    }
    expect(previous).toBe('Line one "quoted".[1]\n\n- item é\u{1F600}[2]');
    expect(readPartialAnswer(full).status).toBe("answered");
  });

  it("returns nothing before the answer starts", () => {
    expect(readPartialAnswer('{"status":"par')).toEqual({ status: null, answer: "" });
    expect(readPartialAnswer('{"status":"partial","ans').answer).toBe("");
  });
});
