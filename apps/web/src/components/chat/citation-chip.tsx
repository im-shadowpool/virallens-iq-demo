"use client";

import type { CitationView } from "@viq/shared";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function pageLabel(page: number | null, pageEnd: number | null) {
  if (page == null) return null;
  return pageEnd && pageEnd !== page ? `pp. ${page}-${pageEnd}` : `p. ${page}`;
}

/** Table quotes arrive as "| a | b |"; show them as "a · b". */
export const displayQuote = (q: string) =>
  q.includes("|")
    ? q
        .replace(/^\s*\|\s*|\s*\|\s*$/g, "")
        .split(/\s*\|\s*/)
        .filter(Boolean)
        .join(" · ")
    : q;

/** A quiet inline [n]. Hover shows where it comes from; click opens the passage. */
export function CitationChip({
  citation,
  active,
  onSelect,
}: {
  citation: CitationView;
  active: boolean;
  onSelect: () => void;
}) {
  const where = [
    citation.documentTitle ?? "Deleted document",
    pageLabel(citation.page, citation.pageEnd),
  ]
    .filter(Boolean)
    .join(", ");
  const warn = !citation.verified || citation.deleted;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onSelect}
          aria-label={`Source ${citation.marker}: ${where}${warn ? ", not verified" : ""}`}
          aria-pressed={active}
          className={cn(
            "mx-0.5 inline-flex h-[1.3rem] min-w-[1.3rem] -translate-y-0.5 items-center justify-center rounded-full px-1.5 align-middle text-sm leading-none font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            warn
              ? "bg-warning/15 text-warning hover:bg-warning/25"
              : "bg-muted text-muted-foreground hover:bg-primary-soft hover:text-primary",
            active &&
              !warn &&
              "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
            active && warn && "ring-2 ring-warning/50",
          )}
        >
          {citation.marker}
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-sm flex-col items-start gap-1 py-2">
        <span className="font-medium">{where}</span>
        {citation.quote ? (
          <span className="line-clamp-3 opacity-80">"{displayQuote(citation.quote)}"</span>
        ) : null}
        {warn ? (
          <span className="opacity-80">
            {citation.deleted ? "Source deleted" : "Quote not found word for word"}
          </span>
        ) : null}
      </TooltipContent>
    </Tooltip>
  );
}
