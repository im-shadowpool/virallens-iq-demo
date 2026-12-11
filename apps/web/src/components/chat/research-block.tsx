"use client";

import { GlobeHemisphereWestIcon } from "@phosphor-icons/react";
import type { WebResearch } from "@viq/shared";
import { RichText } from "./rich-text";

/**
 * Research mode's web part. Visually separate from the document answer and labelled as not
 * coming from the user's documents: these facts are not checked against any file.
 */
export function ResearchBlock({ research }: { research: WebResearch }) {
  return (
    <section
      aria-label="Beyond your documents"
      className="mt-5 rounded-2xl border border-dashed bg-muted/30 p-4 sm:p-5"
    >
      <header className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        <GlobeHemisphereWestIcon weight="duotone" className="size-5 text-primary" />
        <h3 className="font-semibold">Beyond your documents</h3>
        <span className="text-sm text-muted-foreground">
          From the web, not checked against your files
        </span>
      </header>
      <RichText
        text={research.text}
        citations={[]}
        activeMarker={null}
        onCite={() => undefined}
        webSources={research.sources}
      />
      {research.sources.length ? (
        <ol className="mt-4 space-y-1 border-t pt-3">
          {research.sources.map((s, i) => (
            <li key={s.url} className="flex min-w-0 gap-2 text-sm">
              <span className="shrink-0 text-muted-foreground tabular-nums">{i + 1}.</span>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="min-w-0 truncate underline-offset-4 hover:text-primary hover:underline"
              >
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
