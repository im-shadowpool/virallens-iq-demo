/**
 * Helpers that shape answer text for reading. Used by the API before an answer is saved and by
 * the web app while an answer is still being written, so both show the same layout.
 */

/**
 * A sentence end in a grounded answer: end punctuation next to one or more citation markers
 * ("...per year.[1] Then" or "...per year [1][2]. Then"), followed by the start of a new
 * sentence. Requiring a marker keeps abbreviations like "B. Tech." from being split.
 */
const SENTENCE_END =
  /(?<=(?:[.!?]["')\]]?(?:\[\d+\])+)|(?:(?:\[\d+\])+[.!?]["')]?))\s+(?=["'(]?[\p{Lu}\p{Lo}\d])/gu;

const LONG_PARAGRAPH = 420;
const MAX_SENTENCES = 3;
const SOFT_LIMIT = 280;

/**
 * Splits a long single paragraph into short ones (two or three sentences each). Lists, tables
 * and paragraphs that are already short are left exactly as they are. Only whitespace changes,
 * so citation markers and wording stay untouched.
 */
export function tidyParagraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((block) => {
      if (block.length <= LONG_PARAGRAPH || block.includes("\n")) return block;
      if (/^\s*(?:[-*•|]|\d+[.)])\s/.test(block)) return block;
      const sentences = block.split(SENTENCE_END);
      if (sentences.length < 3) return block;
      const paragraphs: string[] = [];
      let current: string[] = [];
      for (const s of sentences) {
        current.push(s);
        const length = current.join(" ").length;
        if (current.length >= MAX_SENTENCES || (current.length >= 2 && length >= SOFT_LIMIT)) {
          paragraphs.push(current.join(" "));
          current = [];
        }
      }
      if (current.length) {
        // A lone short sentence at the end joins the paragraph before it.
        const tail = current.join(" ");
        if (current.length === 1 && paragraphs.length && tail.length < 120)
          paragraphs[paragraphs.length - 1] += ` ${tail}`;
        else paragraphs.push(tail);
      }
      return paragraphs.join("\n\n");
    })
    .join("\n\n");
}

/**
 * Suggested follow-ups are sent as the user's own next question when clicked, so they must read
 * as something the user asks ("What are the course codes?"), never an offer from the assistant
 * ("Do you want the course codes too?"), which makes no sense as a question to the documents.
 */
const OFFER =
  /^(?:do you (?:want|need|wish)|would you (?:like|want|prefer)|shall i|want me to|need me to|should i (?:show|list|give|explain|share|find|pull|look|add|include|summari[sz]e|break)|can i (?:show|help|give|list|explain|share|find|pull|add|summari[sz]e)|may i|let me|i can)\b/i;

export const isAskableFollowUp = (q: string) => !OFFER.test(q.trim());
