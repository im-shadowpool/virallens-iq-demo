"use client";

import { NOTE_KIND_INFO, type NoteDetail, nativeLanguageName } from "@viq/shared";
import { formatDate } from "@/components/library/format";
import { VisualBlock } from "@/components/visuals/visual-block";

const Page = ({ page }: { page: number | null }) =>
  page ? (
    <span className="ml-1.5 inline-block rounded-md bg-muted px-1.5 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
      p. {page}
    </span>
  ) : null;

/**
 * The notes themselves, laid out like a document. It is also what prints: the "Download PDF"
 * button prints only this element (see the print rules in globals.css).
 */
export function NoteDocument({ note }: { note: NoteDetail }) {
  const c = note.content;
  if (!c) return null;
  return (
    <article lang={note.language} dir="auto" data-print-root className="space-y-8 leading-relaxed">
      <header className="border-b pb-6">
        <p className="text-sm font-medium tracking-wide text-primary uppercase">
          {NOTE_KIND_INFO[note.kind].label}
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance">{c.title}</h2>
        <p className="mt-2 text-muted-foreground">
          From "{note.documentTitle}"{note.versionNo ? `, version ${note.versionNo}` : ""} ·{" "}
          {nativeLanguageName(note.language)} · {formatDate(note.createdAt)}
        </p>
        {c.overview ? <p className="mt-4 text-lg">{c.overview}</p> : null}
      </header>

      {c.visuals.length ? (
        <div className="grid gap-4">
          {c.visuals.map((v) => (
            <VisualBlock
              key={`${v.type}-${v.title}`}
              visual={v}
              renderRef={(item) => <Page page={item.page} />}
            />
          ))}
        </div>
      ) : null}

      {c.sections.map((s) => (
        <section key={s.heading}>
          <h3 className="text-xl font-semibold tracking-tight">{s.heading}</h3>
          <ul className="mt-3 list-disc space-y-2 pl-6 marker:text-primary">
            {s.points.map((p) => (
              <li key={p.text} className="pl-1">
                {p.text}
                <Page page={p.page} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {c.keyTerms.length ? (
        <section>
          <h3 className="text-xl font-semibold tracking-tight">Key terms</h3>
          <dl className="mt-3 divide-y rounded-2xl border">
            {c.keyTerms.map((t) => (
              <div key={t.term} className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
                <dt className="font-semibold">{t.term}</dt>
                <dd className="text-muted-foreground">
                  {t.meaning}
                  <Page page={t.page} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {c.questions.length ? (
        <section>
          <h3 className="text-xl font-semibold tracking-tight">Test yourself</h3>
          <ol className="mt-3 space-y-3">
            {c.questions.map((q, i) => (
              <li key={q.question} className="rounded-2xl border p-4">
                <p className="font-medium">
                  {i + 1}. {q.question}
                </p>
                <details className="group mt-2" open={false}>
                  <summary
                    data-print-hide
                    className="cursor-pointer text-primary select-none group-open:hidden"
                  >
                    Show answer
                  </summary>
                  <p className="text-muted-foreground">
                    {q.answer}
                    <Page page={q.page} />
                  </p>
                </details>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <footer className="border-t pt-4 text-sm text-muted-foreground">
        Written by ViralLens IQ from your document
        {c.partial ? " (a long document, so selected parts were read)" : ""}. Check important
        details against the pages shown.
      </footer>
    </article>
  );
}
