"use client";

import { CheckIcon } from "@phosphor-icons/react";
import type { ConversationScope, DocumentSummary } from "@viq/shared";
import { useState } from "react";
import { DocIcon } from "@/components/library/file-icon";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

function meta(d: DocumentSummary) {
  if (!d.current) return d.latest.status === "failed" ? "Couldn't be read" : "Reading…";
  return [
    d.sourceUrl ? new URL(d.sourceUrl).hostname.replace(/^www\./, "") : d.documentType,
    d.current.pageCount ? `${d.current.pageCount} pages` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * The documents a new chat will search, as cards. Nothing picked means every document;
 * clicking cards narrows the search to just those. Shows one row until expanded.
 */
export function DocumentGrid({
  documents,
  scope,
  onScope,
  title = "Search in",
  readOnly = false,
  action,
}: {
  documents: DocumentSummary[];
  scope?: ConversationScope;
  onScope?: (s: ConversationScope) => void;
  title?: string;
  readOnly?: boolean;
  action?: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const picked = scope?.type === "documents" ? new Set(scope.documentIds) : null;

  const toggle = (id: string) => {
    if (!onScope) return;
    const next = new Set(picked ?? []);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onScope(next.size ? { type: "documents", documentIds: [...next] } : { type: "all" });
  };

  return (
    <section aria-label={title} className="@container">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
        {!readOnly ? (
          <span className="text-sm text-subtle-foreground">
            {picked ? `${picked.size} of ${documents.length} selected` : "All documents"}
          </span>
        ) : null}
        <span className="ml-auto flex items-center gap-1">
          {!readOnly && picked ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-base"
              onClick={() => onScope?.({ type: "all" })}
            >
              Use all documents
            </Button>
          ) : null}
          {action}
        </span>
      </div>
      <ul className="grid grid-cols-1 gap-2 @md:grid-cols-2 @2xl:grid-cols-3">
        {documents.map((d, i) => {
          const ready = Boolean(d.current);
          const on = picked ? picked.has(d.id) : true;
          const content = (
            <>
              <DocIcon doc={d} className="size-9 rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{d.title}</span>
                <span className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                  {!ready && d.latest.status !== "failed" ? <Spinner className="size-3" /> : null}
                  {meta(d)}
                </span>
              </span>
              {!readOnly && picked?.has(d.id) ? (
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon weight="bold" className="size-3" />
                </span>
              ) : null}
            </>
          );
          return (
            <li
              key={d.id}
              className={cn(
                "min-w-0",
                // Collapsed: one row, which is 2 cards (or 3 when the column is wide).
                !expanded && i === 2 && "hidden @2xl:block",
                !expanded && i > 2 && "hidden",
              )}
            >
              {readOnly ? (
                <div className="flex h-full items-center gap-3 rounded-2xl border bg-card p-3">
                  {content}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!ready}
                  aria-pressed={picked ? picked.has(d.id) : false}
                  onClick={() => toggle(d.id)}
                  className={cn(
                    "flex h-full w-full items-center gap-3 rounded-2xl border bg-card p-3 text-left transition-[border-color,background-color,opacity] hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60",
                    picked?.has(d.id) && "border-primary/60 bg-primary-soft/40",
                    picked && !on && "opacity-70",
                  )}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {documents.length > 2 ? (
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "mt-2 text-base text-muted-foreground",
            documents.length === 3 && !expanded && "@2xl:hidden",
          )}
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
        >
          {expanded ? "Show fewer" : `Show all ${documents.length}`}
        </Button>
      ) : null}
    </section>
  );
}
