"use client";

import { ArrowRightIcon, CloudArrowUpIcon, SparkleIcon } from "@phosphor-icons/react";
import { useQueries } from "@tanstack/react-query";
import type { ConversationScope, DocumentDetail, DocumentSummary, SpaceDetail } from "@viq/shared";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { documentKeys } from "@/hooks/use-documents";
import { useSpaceSuggestions } from "@/hooks/use-spaces";
import { api } from "@/lib/api";
import { DocumentGrid } from "./document-grid";

function Suggestions({
  items,
  loading,
  onPick,
}: {
  items: string[];
  loading: boolean;
  onPick: (q: string) => void;
}) {
  if (!loading && !items.length) return null;
  return (
    <section aria-label="Suggested questions">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <SparkleIcon weight="fill" className="size-3.5 text-primary" /> Questions your documents can
        answer
      </h2>
      <ul className="divide-y border-y">
        {loading && !items.length
          ? [0, 1, 2].map((i) => (
              <li key={i} className="py-3">
                <Skeleton className="h-5 w-2/3" />
              </li>
            ))
          : items.map((q) => (
              <li key={q}>
                <button
                  type="button"
                  onClick={() => onPick(q)}
                  className="group flex w-full min-w-0 items-center gap-3 px-1 py-2.5 text-left transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="min-w-0 flex-1 truncate">{q}</span>
                  <ArrowRightIcon className="size-4 shrink-0 text-subtle-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none" />
                </button>
              </li>
            ))}
      </ul>
    </section>
  );
}

/** Questions from the briefs of the documents in scope (up to four). */
function useBriefQuestions(pool: DocumentSummary[], enabled: boolean) {
  const sources = enabled ? pool.slice(0, 3) : [];
  const details = useQueries({
    queries: sources.map((d) => ({
      queryKey: documentKeys.detail(d.id),
      queryFn: () => api<DocumentDetail>(`/api/documents/${d.id}`),
      staleTime: 60_000,
    })),
  });
  const perDoc = sources.length === 1 ? 4 : 2;
  const items = details
    .flatMap((q) => (q.data?.brief?.suggestedQuestions ?? []).slice(0, perDoc))
    .slice(0, 4);
  return { items, loading: details.some((q) => q.isPending) };
}

/**
 * The new-chat screen: a greeting, the question box in the middle, what will be searched,
 * and questions the documents can answer. Inside a space it shows the space instead.
 */
export function Starter({
  documents,
  scope,
  onScope,
  onPick,
  composer,
  space,
}: {
  documents: DocumentSummary[];
  scope: ConversationScope;
  onScope: (s: ConversationScope) => void;
  /** Sends a suggested question. */
  onPick: (q: string) => void;
  composer: ReactNode;
  space?: SpaceDetail | null;
}) {
  const inSpace = space ? documents.filter((d) => space.documentIds.includes(d.id)) : documents;
  const ready = inSpace.filter((d) => d.current);
  const pool =
    scope.type === "documents" ? ready.filter((d) => scope.documentIds.includes(d.id)) : ready;
  const brief = useBriefQuestions(pool, !space);
  const spaceQs = useSpaceSuggestions(space?.id ?? null, space?.documentCount ?? 0);
  const suggestions = space
    ? { items: spaceQs.data?.questions ?? [], loading: spaceQs.isPending && ready.length > 0 }
    : brief;

  if (!space && !documents.length) {
    return (
      <div className="mx-auto grid max-w-md place-items-center py-20 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
          <CloudArrowUpIcon weight="duotone" className="size-7" />
        </span>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight">Add a document first</h2>
        <p className="mt-2 text-muted-foreground">
          Answers come only from documents in your library, so there is nothing to search yet.
        </p>
        <Button asChild className="mt-6">
          <Link href="/app">Go to library</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col justify-center gap-8 py-10 md:py-14">
      <div className="text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          {space ? space.name : "What do you want to know?"}
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-muted-foreground">
          {space
            ? space.instructions
              ? "Answers come from this space's documents and follow its instructions."
              : "Answers come only from this space's documents."
            : "Every answer quotes the passage it came from. If your documents don't say, you'll be told instead of getting a guess."}
        </p>
      </div>

      {composer}

      {space && !inSpace.length ? (
        <div className="rounded-2xl border border-dashed p-6 text-center">
          <p className="font-medium">This space has no documents yet</p>
          <p className="mt-1 text-muted-foreground">Add files or web links to it first.</p>
          <Button asChild variant="outline" className="mt-4">
            <Link href={`/app/spaces?id=${space.id}`}>Open the space</Link>
          </Button>
        </div>
      ) : (
        <DocumentGrid
          documents={inSpace}
          scope={scope}
          onScope={onScope}
          readOnly={Boolean(space)}
          title={space ? "In this space" : "Search in"}
          action={
            space ? (
              <Button asChild variant="ghost" size="sm" className="text-base">
                <Link href={`/app/spaces?id=${space.id}`}>Manage space</Link>
              </Button>
            ) : null
          }
        />
      )}

      {!ready.length && inSpace.length ? (
        <p className="text-center text-muted-foreground">
          Your documents are still being read. You can ask as soon as one is ready.
        </p>
      ) : (
        <Suggestions items={suggestions.items} loading={suggestions.loading} onPick={onPick} />
      )}
    </div>
  );
}
