/**
 * Demo content for the homepage and auth pages: one fictional research paper (and the files around
 * it) used by every scene, so the numbers agree wherever they appear. The quote, the answer, the
 * table and the brief all come from the same passage below; change them together.
 */
export const PAPER = {
  file: "sleep-study-v2.pdf",
  title: "Later school start times and teen sleep: a 12-week trial",
  section: "3.2 Sleep duration",
  before: "Compared with the standard schedule, students in the later-start group ",
  quote: "slept a mean of 34 minutes longer per night",
  after: " (95% CI 27 to 41), with no change in bedtime.",
  table: [
    ["Group", "Mean sleep", "Students"],
    ["Standard start, 8:00", "7 h 08 min", "212"],
    ["Later start, 8:50", "7 h 42 min", "198"],
  ],
  page: 6,
  pages: 14,
} as const;

/** The other files on the desk. Names only; their text is never quoted. */
export const LIBRARY = {
  review: "literature-review.docx",
  notes: "lab-notes.md",
  scan: "survey-scan.jpg",
  methods: "methods-appendix.pdf",
} as const;

export const QUESTION = "How much longer did students sleep with the later start?";

export const ANSWER = "34 minutes more per night on average, and their bedtimes didn't change.";

export const FOLLOW_UPS = [
  "How many students took part?",
  "How was sleep measured?",
  "What were the study's limitations?",
] as const;
