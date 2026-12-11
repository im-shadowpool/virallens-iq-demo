/**
 * Demo content for the homepage, taken from the repo's own fictional samples (/samples, generated
 * by apps/api/scripts/make-samples.ts) and the eval questions, so every scene shows what the
 * product really does with those files.
 */
export const LEASE = {
  file: "harbor-lease-v2.pdf",
  header: "Harbor Point Properties · Residential lease",
  clauseTitle: "4. Late Payment",
  before: "Rent received after the fifth business day of the month incurs a ",
  quote: "late fee of $75 for each day it remains unpaid",
  after: ", up to a maximum of $600 per month.",
  table: [
    ["Days late", "Fee per day", "Monthly cap"],
    ["1 to 5", "$0", "$0"],
    ["6 or more", "$75", "$600"],
  ],
  page: 1,
  pages: 2,
} as const;

export const QUESTION = "What is the late fee if rent is paid late?";

export const ANSWER =
  "$75 for each day the rent stays unpaid after the fifth business day, up to $600 a month.";

export const FOLLOW_UPS = [
  "What does a returned payment cost?",
  "When is rent due each month?",
  "Can the landlord raise the rent?",
] as const;

/** An eval question the samples can't answer: the lease never names an early-termination fee. */
export const UNANSWERABLE = "What is the fee for breaking the lease early?";
