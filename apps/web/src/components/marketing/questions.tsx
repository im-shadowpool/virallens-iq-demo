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
    a: "5 GB of private cloud storage per account, free during this preview. Every version of every file counts, and Settings › Storage shows what is using space. Files sit in a private bucket and open only through links that expire after 5 minutes.",
  },
  {
    q: "Can it read scanned documents and photos?",
    a: "Yes. PDF pages without a text layer and photos (PNG, JPEG, WebP) are read with OCR, tables included, up to 40 pages a file. They keep their page numbers, so citations still point at the right page.",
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
    q: "What happens when I upload a new version?",
    a: "The old version keeps answering until the new one finishes processing, then the new one becomes current and the old passages leave search. Answers only ever quote the current version.",
  },
  {
    q: "What does delete remove?",
    a: "Everything: the stored file and all its versions, the extracted text, the search index, and the quotes in your past chats, including the text of answers that quoted it. Deleting your account (Settings › Account) does the same for everything you own, then removes the account.",
  },
  {
    q: "Which AI does it use?",
    a: "Search runs on our own server with an open embedding model. Answers, notes and OCR use OpenAI models, which receive your question and the passages (or scanned pages) needed. This is a preview: our OpenAI project shares data with OpenAI to keep it free, so please don't upload anything confidential.",
  },
];

/** Questions, answered in full on the page: no accordion to open, nothing hidden. */
export function Questions() {
  return (
    <section
      id="questions"
      aria-labelledby="questions-title"
      className="scroll-mt-24 bg-cream py-28 md:py-36"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2
            id="questions-title"
            className="font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
          >
            Good to know.
          </h2>
          <p className="max-w-[34ch] text-lg leading-relaxed text-ink-soft md:text-right">
            The short version: private, sourced, and honest about what it can't find.
          </p>
        </div>
        <dl className="mt-14 border-b border-ink/12">
          {FAQ.map((item, i) => (
            <div
              key={item.q}
              className="group grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-ink/12 py-7 md:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] md:gap-12"
            >
              <dt className="flex gap-4 font-display text-xl leading-snug font-semibold tracking-[-0.015em] text-ink md:text-2xl">
                <span className="mt-1.5 font-mono text-sm font-normal text-ink-soft tabular-nums transition-colors duration-300 group-hover:text-indigo">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="transition-transform duration-500 ease-(--ease-expo) group-hover:translate-x-1">
                  {item.q}
                </span>
              </dt>
              <dd className="max-w-[60ch] pl-10 leading-relaxed text-ink-soft md:pl-0">{item.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
