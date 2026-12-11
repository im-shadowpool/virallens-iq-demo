"use client";

import { ChatCircleTextIcon, CloudArrowUpIcon, SparkleIcon } from "@phosphor-icons/react";
import { useQueries } from "@tanstack/react-query";
import type { ConversationScope, DocumentDetail, DocumentSummary } from "@viq/shared";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { documentKeys } from "@/hooks/use-documents";
import { api } from "@/lib/api";
import { ScopePicker } from "./scope-picker";

/** Shown before the first question: what to search, and questions the documents can answer. */
export function Starter({
  documents,
  scope,
  onScope,
  onPick,
}: {
  documents: DocumentSummary[];
  scope: ConversationScope;
  onScope: (s: ConversationScope) => void;
  onPick: (q: string) => void;
}) {
  const ready = documents.filter((d) => d.current);
  const pool =
    scope.type === "documents" ? ready.filter((d) => scope.documentIds.includes(d.id)) : ready;
  const sources = pool.slice(0, 3);
  const details = useQueries({
    queries: sources.map((d) => ({
      queryKey: documentKeys.detail(d.id),
      queryFn: () => api<DocumentDetail>(`/api/documents/${d.id}`),
      staleTime: 60_000,
    })),
  });
  const perDoc = sources.length === 1 ? 4 : 2;
  const suggestions = details.flatMap((q, i) =>
    (q.data?.brief?.suggestedQuestions ?? [])
      .slice(0, perDoc)
      .map((text) => ({ text, doc: sources[i]?.title })),
  );
  const loading = details.some((q) => q.isPending);

  if (!ready.length) {
    const processing = documents.length > 0;
    return (
      <div className="mx-auto grid max-w-md place-items-center py-16 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
          <CloudArrowUpIcon weight="duotone" className="size-7" />
        </span>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight">
          {processing ? "Your documents are still being read" : "Add a document first"}
        </h2>
        <p className="mt-2 text-muted-foreground">
          {processing
            ? "You can ask as soon as one is ready. It usually takes under a minute."
            : "Answers come only from documents in your library, so there is nothing to search yet."}
        </p>
        <Button asChild className="mt-6">
          <Link href="/app">Go to library</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl py-10 md:py-16">
      <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
        <ChatCircleTextIcon weight="duotone" className="size-6" />
      </span>
      <h2 className="mt-5 text-3xl font-semibold tracking-tight text-balance">
        What do you want to know?
      </h2>
      <p className="mt-2 text-muted-foreground">
        Every answer quotes the passage it came from. If your documents don't say, you'll be told so
        instead of getting a guess.
      </p>
      <div className="mt-6">
        <ScopePicker scope={scope} onChange={onScope} documents={documents} />
      </div>
      <div className="mt-8">
        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <SparkleIcon weight="fill" className="size-4 text-primary" /> Questions your documents can
          answer
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {loading && !suggestions.length
            ? [0, 1, 2, 3].map((i) => (
                <li key={i}>
                  <Skeleton className="h-16 w-full rounded-xl" />
                </li>
              ))
            : suggestions.map((s) => (
                <li key={s.text}>
                  <button
                    type="button"
                    onClick={() => onPick(s.text)}
                    className="flex h-full w-full flex-col items-start gap-1 rounded-xl border bg-card p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[var(--shadow-soft)] focus-visible:outline-2 focus-visible:outline-ring motion-reduce:hover:translate-y-0"
                  >
                    <span>{s.text}</span>
                    {sources.length > 1 && s.doc ? (
                      <span className="text-xs text-subtle-foreground">{s.doc}</span>
                    ) : null}
                  </button>
                </li>
              ))}
        </ul>
        {!loading && !suggestions.length ? (
          <p className="mt-3 text-muted-foreground">
            Ask anything about the documents you selected.
          </p>
        ) : null}
      </div>
    </div>
  );
}
