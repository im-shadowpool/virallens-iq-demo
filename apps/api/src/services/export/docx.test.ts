import type { NoteDetail } from "@viq/shared";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { noteToDocx } from "./docx";

const note: NoteDetail = {
  id: "00000000-0000-4000-8000-000000000001",
  documentId: "00000000-0000-4000-8000-000000000002",
  documentTitle: "Harbor lease",
  versionNo: 2,
  outdated: false,
  kind: "notes",
  language: "hi",
  title: "Short notes",
  status: "ready",
  error: null,
  createdAt: new Date("2026-12-11").toISOString(),
  content: {
    title: "हार्बर लीज़: संक्षिप्त नोट्स",
    overview: "यह एक आवासीय पट्टा है।",
    sections: [{ heading: "किराया", points: [{ text: "देर से भुगतान पर $75 शुल्क", page: 2 }] }],
    keyTerms: [{ term: "Deposit", meaning: "$3,600, returned within 14 days", page: 3 }],
    questions: [{ question: "Late fee?", answer: "$75", page: 2 }],
    visuals: [
      {
        type: "bar",
        title: "Fees",
        unit: "USD",
        items: [
          { label: "Late fee", display: "$75", value: 75, detail: null, marker: null, page: 2 },
          { label: "Cap", display: "$600", value: 600, detail: null, marker: null, page: 2 },
        ],
      },
    ],
    partial: false,
  },
};

describe("noteToDocx", () => {
  it("writes a Word file containing the notes in their own script", async () => {
    const bytes = await noteToDocx(note);
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    const zip = await JSZip.loadAsync(bytes);
    const xml = await zip.file("word/document.xml")?.async("string");
    const styles = await zip.file("word/styles.xml")?.async("string");
    expect(xml).toContain("हार्बर लीज़");
    expect(xml).toContain("देर से भुगतान");
    expect(xml).toContain("Test yourself");
    // Complex scripts (all ten Indian languages) default to a font that covers them.
    expect(styles).toMatch(/w:cs="Nirmala UI"/);
  });
});
