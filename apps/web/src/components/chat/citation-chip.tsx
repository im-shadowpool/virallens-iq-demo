"use client";

import type { CitationView } from "@viq/shared";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function pageLabel(page: number | null, pageEnd: number | null) {
  if (page == null) return null;
  return pageEnd && pageEnd !== page ? `pp. ${page}-${pageEnd}` : `p. ${page}`;
}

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
            "mx-0.5 inline-flex h-5 min-w-5 -translate-y-px items-center justify-center rounded-md px-1 align-middle font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            warn
              ? "bg-warning/15 text-warning hover:bg-warning/25"
              : "bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground",
            active && !warn && "bg-primary text-primary-foreground",
            active && warn && "ring-2 ring-warning/50",
          )}
        >
          {citation.marker}
        </button>
      </TooltipTrigger>
      <TooltipContent>{where}</TooltipContent>
    </Tooltip>
  );
}
