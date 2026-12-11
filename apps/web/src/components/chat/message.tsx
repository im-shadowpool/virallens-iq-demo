"use client";

import {
  ArrowClockwiseIcon,
  CheckCircleIcon,
  FileTextIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  WarningCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import type { MessageView } from "@viq/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { pageLabel } from "./citation-chip";
import { RichText } from "./rich-text";
import type { SourceSelection } from "./types";

/** Table quotes arrive as "| a | b |"; show them as "a · b". */
const displayQuote = (q: string) =>
  q.includes("|")
    ? q
        .replace(/^\s*\|\s*|\s*\|\s*$/g, "")
        .split(/\s*\|\s*/)
        .filter(Boolean)
        .join(" · ")
    : q;

export function UserMessage({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary-soft px-4 py-2.5 whitespace-pre-wrap text-foreground">
        {content}
      </p>
    </div>
  );
}

function SourcesList({
  message,
  active,
  onSelect,
}: {
  message: MessageView;
  active: string | null;
  onSelect: (s: SourceSelection) => void;
}) {
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm font-medium text-muted-foreground">Sources</p>
      <ul className="grid grid-cols-1 gap-2">
        {message.citations.map((c) => {
          const isActive = active === `${message.id}:${c.marker}`;
          return (
            <li key={c.marker} className="min-w-0">
              <button
                type="button"
                onClick={() => onSelect({ kind: "citation", messageId: message.id, citation: c })}
                className={cn(
                  "flex w-full gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring",
                  isActive && "border-primary/60 bg-primary-soft/40",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-md font-mono text-xs font-semibold",
                    c.verified && !c.deleted
                      ? "bg-primary-soft text-primary"
                      : "bg-warning/15 text-warning",
                  )}
                >
                  {c.marker}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 text-sm">
                    <span className="truncate font-medium">
                      {c.documentTitle ?? "Deleted document"}
                    </span>
                    {c.versionNo ? (
                      <span className="text-subtle-foreground">v{c.versionNo}</span>
                    ) : null}
                    {pageLabel(c.page, c.pageEnd) ? (
                      <span className="text-subtle-foreground">{pageLabel(c.page, c.pageEnd)}</span>
                    ) : null}
                  </span>
                  {c.quote ? (
                    <span className="mt-1 line-clamp-2 block text-muted-foreground">
                      "{displayQuote(c.quote)}"
                    </span>
                  ) : null}
                  <span className="mt-1.5 flex items-center gap-1.5 text-xs">
                    {c.deleted ? (
                      <span className="text-muted-foreground">Source deleted</span>
                    ) : c.verified ? (
                      <span className="flex items-center gap-1 text-success">
                        <CheckCircleIcon weight="fill" className="size-3.5" /> Quote found in the
                        source
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-warning">
                        <WarningIcon weight="fill" className="size-3.5" /> Quote not found word for
                        word
                      </span>
                    )}
                    {c.superseded ? (
                      <span className="text-muted-foreground">· a newer version exists</span>
                    ) : null}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AssistantMessage({
  message,
  active,
  onSelect,
  onRetry,
}: {
  message: MessageView;
  active: string | null;
  onSelect: (s: SourceSelection) => void;
  onRetry?: () => void;
}) {
  if (message.outcome === "error") {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4"
      >
        <WarningCircleIcon weight="fill" className="size-5 shrink-0 text-destructive" />
        <p className="min-w-0 flex-1">{message.content}</p>
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <ArrowClockwiseIcon /> Try again
          </Button>
        ) : null}
      </div>
    );
  }

  if (message.outcome === "abstained") {
    return (
      <div className="rounded-2xl border border-dashed bg-card/60 p-4 animate-in fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
        <div className="flex gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
            <MagnifyingGlassIcon weight="bold" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="font-medium">No answer, on purpose</p>
            <p className="mt-0.5 text-muted-foreground">{message.content}</p>
          </div>
        </div>
        {message.closest.length ? (
          <ul className="mt-4 grid min-w-0 grid-cols-1 gap-2 sm:pl-11">
            {message.closest.map((s) => (
              <li key={s.chunkId} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onSelect({ kind: "passage", chunkId: s.chunkId })}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl border bg-background px-3 py-2 text-left transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring",
                    active === `p:${s.chunkId}` && "border-primary/60",
                  )}
                >
                  <FileTextIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{s.documentTitle}</span>
                    {s.heading ? (
                      <span className="text-muted-foreground">
                        {" "}
                        · {s.heading.split(" › ").at(-1)}
                      </span>
                    ) : null}
                  </span>
                  {s.page ? (
                    <span className="shrink-0 text-sm text-subtle-foreground">p. {s.page}</span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }

  if (message.citations.length && message.citations.every((c) => c.deleted)) {
    return (
      <p className="flex items-center gap-2 rounded-2xl border border-dashed p-4 text-muted-foreground">
        <TrashIcon className="size-4 shrink-0" />
        {message.content}
      </p>
    );
  }

  const activeMarker = active?.startsWith(`${message.id}:`)
    ? Number(active.slice(message.id.length + 1))
    : null;
  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
      <RichText
        text={message.content}
        citations={message.citations}
        activeMarker={activeMarker}
        onCite={(c) => onSelect({ kind: "citation", messageId: message.id, citation: c })}
      />
      {message.citations.length ? (
        <SourcesList message={message} active={active} onSelect={onSelect} />
      ) : null}
    </div>
  );
}
