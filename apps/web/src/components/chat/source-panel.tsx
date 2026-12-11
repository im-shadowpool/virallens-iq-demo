"use client";

import {
  ArrowSquareOutIcon,
  CheckCircleIcon,
  ClockCounterClockwiseIcon,
  TrashIcon,
  WarningIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { SourcePassage } from "@viq/shared";
import Link from "next/link";
import { type ReactNode, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSource } from "@/hooks/use-chat";
import { openOriginal } from "@/hooks/use-documents";
import { findQuoteRanges, parseMarkdownTable, rowMatchesQuote } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { pageLabel } from "./citation-chip";
import type { SourceSelection } from "./types";

function Mark({ children }: { children: ReactNode }) {
  return (
    <mark data-quote className="rounded-sm bg-highlight px-0.5 text-highlight-foreground">
      {children}
    </mark>
  );
}

function PassageBody({ passage, quote }: { passage: SourcePassage; quote: string | null }) {
  const rows = passage.kind === "table" ? parseMarkdownTable(passage.content) : null;
  if (rows) {
    const [head, ...body] = rows;
    return (
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-left text-sm">
          {head ? (
            <thead className="bg-muted/60">
              <tr>
                {head.map((c, i) => (
                  <th key={`h${i}`} className="px-3 py-2 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
          ) : null}
          <tbody className="divide-y">
            {body.map((r, ri) => {
              const hit = quote ? rowMatchesQuote(r, quote) : false;
              return (
                <tr
                  key={`r${ri}`}
                  data-quote={hit || undefined}
                  className={cn(hit && "bg-highlight text-highlight-foreground")}
                >
                  {r.map((c, ci) => (
                    <td key={`c${ci}`} className="px-3 py-2">
                      {c}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  const ranges = quote ? findQuoteRanges(passage.content, quote) : [];
  const parts: ReactNode[] = [];
  let at = 0;
  ranges.forEach((r, i) => {
    if (r.start > at) parts.push(passage.content.slice(at, r.start));
    parts.push(<Mark key={`m${i}`}>{passage.content.slice(r.start, r.end)}</Mark>);
    at = r.end;
  });
  parts.push(passage.content.slice(at));
  return <p className="leading-relaxed whitespace-pre-line">{parts}</p>;
}

/** Shows the exact passage behind a citation, with the quoted words highlighted. */
export function SourcePanel({
  selection,
  onClose,
}: {
  selection: SourceSelection;
  onClose: () => void;
}) {
  const citation = selection.kind === "citation" ? selection.citation : null;
  const chunkId = selection.kind === "passage" ? selection.chunkId : (citation?.chunkId ?? null);
  const { data: passage, isPending, error } = useSource(chunkId);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Bring the highlighted words into view once the passage renders.
  useEffect(() => {
    if (!passage) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bodyRef.current
      ?.querySelector("[data-quote]")
      ?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [passage]);

  const title = passage?.documentTitle ?? citation?.documentTitle ?? "Source";
  const page = passage
    ? pageLabel(passage.page, passage.pageEnd)
    : citation
      ? pageLabel(citation.page, citation.pageEnd)
      : null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start gap-3 border-b p-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {citation ? `Source ${citation.marker}` : "Closest passage"}
          </p>
          <h3 className="mt-1 truncate text-lg font-semibold">{title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {passage ? (
              <Badge variant={passage.isCurrent ? "secondary" : "outline"}>
                v{passage.versionNo}
              </Badge>
            ) : null}
            {page ? <span>{page}</span> : null}
            {passage?.heading ? (
              <span className="truncate">{passage.heading.split(" › ").slice(-2).join(" › ")}</span>
            ) : null}
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close source">
          <XIcon />
        </Button>
      </div>

      <div ref={bodyRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {citation ? (
          citation.deleted ? (
            <Notice icon={<TrashIcon weight="fill" className="size-4" />} tone="muted">
              The document behind this citation was deleted, so its text is gone.
            </Notice>
          ) : citation.verified ? (
            <Notice icon={<CheckCircleIcon weight="fill" className="size-4" />} tone="success">
              The quoted words appear in this passage exactly as highlighted.
            </Notice>
          ) : (
            <Notice icon={<WarningIcon weight="fill" className="size-4" />} tone="warning">
              We couldn't find this quote word for word in the passage. Check the claim yourself
              before relying on it.
            </Notice>
          )
        ) : null}

        {citation?.superseded && !citation.deleted ? (
          <Notice
            icon={<ClockCounterClockwiseIcon weight="bold" className="size-4" />}
            tone="muted"
          >
            This answer used version {citation.versionNo}. A newer version has replaced it since;
            ask again to use the latest text.
          </Notice>
        ) : null}

        {chunkId === null ? (
          citation?.quote ? (
            <blockquote className="rounded-xl border-l-4 border-highlight bg-muted/50 p-4 italic">
              "{citation.quote}"
            </blockquote>
          ) : null
        ) : isPending ? (
          <div className="space-y-2" role="status" aria-busy="true" aria-label="Loading passage">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : error || !passage ? (
          <Notice icon={<WarningIcon weight="fill" className="size-4" />} tone="muted">
            This passage is no longer available. It may belong to a replaced version or a deleted
            document.
          </Notice>
        ) : (
          <PassageBody passage={passage} quote={citation?.quote ?? null} />
        )}
      </div>

      {passage ? (
        <div className="flex flex-wrap gap-2 border-t p-4">
          <Button
            variant="outline"
            onClick={() =>
              openOriginal(passage.documentId, passage.versionId, passage.page).catch((e: Error) =>
                toast.error(e.message),
              )
            }
          >
            <ArrowSquareOutIcon /> Open original{passage.page ? ` at p. ${passage.page}` : ""}
          </Button>
          <Button variant="ghost" asChild>
            <Link href={`/app/documents?id=${passage.documentId}`}>Document details</Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function Notice({
  icon,
  tone,
  children,
}: {
  icon: ReactNode;
  tone: "success" | "warning" | "muted";
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        "flex gap-2 rounded-xl p-3",
        tone === "success" && "bg-success/10 text-success",
        tone === "warning" && "bg-warning/10 text-warning",
        tone === "muted" && "bg-muted text-muted-foreground",
      )}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </p>
  );
}
