"use client";

import { ArrowUpRightIcon, CloudArrowUpIcon, SparkleIcon } from "@phosphor-icons/react";
import { useQueries } from "@tanstack/react-query";
import type { ConversationScope, DocumentDetail, DocumentSummary, SpaceDetail } from "@viq/shared";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { documentKeys } from "@/hooks/use-documents";
import { useSpaceSuggestions } from "@/hooks/use-spaces";
import { api } from "@/lib/api";
import { DocumentGrid } from "./document-grid";

/**
 * Questions the documents can answer, as chips sitting right above the question box (where
 * your eyes already are when you're about to type). One click sends it.
 */
export function SuggestionChips({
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
    <section aria-label="Suggested questions" className="mb-3">
      <ul className="flex flex-wrap justify-center gap-2">
        {loading && !items.length
          ? ["w-56", "w-44", "w-64"].map((w) => (
              <li key={w}>
                <Skeleton className={`h-9 rounded-full ${w}`} />
              </li>
            ))
          : items.map((q, i) => (
              <li
                key={q}
                className="rise min-w-0 max-w-full"
                style={{ "--i": i } as React.CSSProperties}
              >
                <button
                  type="button"
                  onClick={() => onPick(q)}
                  className="group flex max-w-full items-center gap-2 rounded-full border bg-card/80 px-3.5 py-1.5 text-left text-muted-foreground backdrop-blur transition-[border-color,background-color,color] hover:border-primary/40 hover:bg-primary-soft/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <SparkleIcon weight="fill" className="size-3.5 shrink-0 text-primary/70" />
                  <span className="truncate">{q}</span>
                  <ArrowUpRightIcon className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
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

/** Suggested questions for a new chat: from the space, or from the briefs of the documents in scope. */
export function useStarterSuggestions({
  documents,
  scope,
  space,
}: {
  documents: DocumentSummary[];
  scope: ConversationScope;
  space?: SpaceDetail | null;
}) {
  const inSpace = space ? documents.filter((d) => space.documentIds.includes(d.id)) : documents;
  const ready = inSpace.filter((d) => d.current);
  const pool =
    scope.type === "documents" ? ready.filter((d) => scope.documentIds.includes(d.id)) : ready;
  const brief = useBriefQuestions(pool, !space);
  const spaceQs = useSpaceSuggestions(space?.id ?? null, space?.documentCount ?? 0);
  if (!ready.length) return { items: [], loading: false };
  return space
    ? { items: (spaceQs.data?.questions ?? []).slice(0, 4), loading: spaceQs.isPending }
    : brief;
}

/**
 * The middle of the new-chat screen: the greeting and what will be searched. The question box
 * and suggestions sit at the bottom, where they stay once the chat starts.
 */
export function Starter({
  documents,
  scope,
  onScope,
  space,
}: {
  documents: DocumentSummary[];
  scope: ConversationScope;
  onScope: (s: ConversationScope) => void;
  space?: SpaceDetail | null;
}) {
  const inSpace = space ? documents.filter((d) => space.documentIds.includes(d.id)) : documents;
  const ready = inSpace.filter((d) => d.current);

  if (!space && !documents.length) {
    return (
      <div className="mx-auto grid max-w-md flex-1 place-content-center place-items-center py-16 text-center rise">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
          <CloudArrowUpIcon weight="duotone" className="size-7" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">Add a document first</h1>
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
    <div className="flex flex-1 flex-col justify-center gap-8 py-10 md:py-14">
      <div className="text-center rise">
        <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          {space ? space.name : "What do you want to know?"}
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-muted-foreground">
          {space
            ? space.instructions
              ? "Answers come from this space's documents and follow its instructions."
              : "Answers come only from this space's documents."
            : "Every answer quotes the passage it came from. If your documents don't say, you'll be told instead of getting a guess."}
        </p>
      </div>

      <div className="rise" style={{ "--i": 2 } as React.CSSProperties}>
        {space && !inSpace.length ? (
          <div className="rounded-2xl border border-dashed p-6 text-center">
            <p className="font-medium">This space has no documents yet</p>
            <p className="mt-1 text-muted-foreground">Add files or web links to it first.</p>
            <Button asChild variant="outline" className="mt-4">
              <Link href={`/app?space=${space.id}`}>Open the space</Link>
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
                  <Link href={`/app?space=${space.id}`}>Open space</Link>
                </Button>
              ) : null
            }
          />
        )}
      </div>

      {!ready.length && inSpace.length ? (
        <p className="text-center text-muted-foreground">
          Your documents are still being read. You can ask as soon as one is ready.
        </p>
      ) : null}
    </div>
  );
}
