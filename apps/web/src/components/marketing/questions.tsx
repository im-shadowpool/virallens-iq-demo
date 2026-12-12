"use client";

import { PlusIcon } from "@phosphor-icons/react/ssr";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { CtaLink } from "./cta-link";

const FAQ = [
  {
    q: "Does it ever make things up?",
    a: "It is built not to. Answers may only use passages retrieved from your documents, every claim carries a citation, and each quote is checked against the original text after the answer is written. When the evidence is weak it declines instead of guessing.",
  },
  {
    q: "Who can see my documents?",
    a: "Only you. Every query filters by your account, and the database checks it again with Row Level Security, so a bug in our app code can't return another person's files. Files are stored privately and are never shared through public links.",
  },
  {
    q: "How much storage do I get?",
    a: "5 GB of private cloud storage per account, free during this preview. Every version of every file counts, and Settings › Storage shows what is using space. Files open only through links that expire after 5 minutes.",
  },
  {
    q: "Can it read scanned documents and photos?",
    a: "Yes. PDF pages without a text layer and photos (PNG, JPEG, WebP) are read with OCR, tables included, up to 40 pages a file. They keep their page numbers, so citations still point at the right page.",
  },
  {
    q: "What are spaces?",
    a: "A space groups documents and web pages for one project, with your own instructions. Chats in a space search only its files. Instructions shape focus and tone, never the evidence rules.",
  },
  {
    q: "Can I use it in my language?",
    a: "Answers and notes can be written in English, Hindi, Bengali, Telugu, Marathi, Tamil, Gujarati, Kannada, Malayalam, Punjabi or Odia, and you can ask in those languages too. Quotes always stay in the document's own words so they can be checked.",
  },
  {
    q: "What is Research mode?",
    a: "By default answers come only from your documents. Research mode adds a separate section from the web, with links, for anything beyond them. It is clearly labelled, never mixed with the checked answer, and only your question is searched, never your documents.",
  },
  {
    q: "What does delete remove?",
    a: "Everything: the stored file and all its versions, the extracted text, the search index, and the quotes in your past chats, including the text of answers that quoted it. Deleting your account (Settings › Account) does the same for everything you own.",
  },
  {
    q: "Which AI does it use?",
    a: "Search runs on our own server with an open embedding model. Answers, notes and OCR use OpenAI models, which receive your question and the passages (or scanned pages) needed. This is a preview: our OpenAI project shares data with OpenAI to keep it free, so please don't upload anything confidential.",
  },
];

/**
 * FAQ as an accordion: every answer starts closed and only one is open at a time. Height eases
 * open with grid rows (site.css, "FAQ"); a closed answer is inert, so it is out of the tab order
 * and hidden from screen readers.
 */
export function Questions() {
  const [open, setOpen] = useState<number | null>(null);
  const base = useId();

  return (
    <section
      id="questions"
      aria-labelledby="questions-title"
      className="scroll-mt-24 bg-cream py-24 md:py-32"
    >
      <div className="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-12 px-5 md:px-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="font-mono text-sm tracking-[0.06em] text-indigo uppercase">FAQ</p>
          <h2
            id="questions-title"
            className="mt-4 font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
          >
            Questions, answered.
          </h2>
          <p className="mt-6 max-w-[38ch] text-lg leading-relaxed text-ink-soft">
            The short version: private, sourced, and honest about what it can't find.
          </p>
          <div className="mt-8">
            <CtaLink href="/sign-up" variant="secondary">
              Try it with your files
            </CtaLink>
          </div>
        </div>

        <div className="border-t border-ink/12">
          {FAQ.map((item, i) => {
            const isOpen = open === i;
            const q = `${base}-q${i}`;
            const a = `${base}-a${i}`;
            return (
              <div key={item.q} className="border-b border-ink/12">
                <h3>
                  <button
                    id={q}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={a}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo"
                  >
                    <span
                      className={cn(
                        "font-display text-xl leading-snug font-semibold tracking-[-0.015em] transition-colors duration-300 md:text-[1.375rem]",
                        isOpen ? "text-indigo" : "text-ink group-hover:text-indigo",
                      )}
                    >
                      {item.q}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-full ring-1 transition-colors duration-300",
                        isOpen
                          ? "bg-indigo text-cream ring-indigo"
                          : "text-ink ring-ink/15 group-hover:bg-ink/5",
                      )}
                    >
                      <PlusIcon
                        weight="bold"
                        className={cn(
                          "size-4 transition-transform duration-500 ease-(--ease-expo) motion-reduce:transition-none",
                          isOpen && "rotate-45",
                        )}
                      />
                    </span>
                  </button>
                </h3>
                <section
                  id={a}
                  aria-labelledby={q}
                  data-open={isOpen ? "" : undefined}
                  inert={!isOpen}
                  className="faq-panel"
                >
                  <div>
                    <p className="max-w-[62ch] pr-14 pb-7 leading-relaxed text-ink-soft">
                      {item.a}
                    </p>
                  </div>
                </section>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
