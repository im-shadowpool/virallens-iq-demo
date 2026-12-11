"use client";

import {
  ArrowBendDownRightIcon,
  ArrowClockwiseIcon,
  CaretDownIcon,
  CheckCircleIcon,
  CheckIcon,
  CopyIcon,
  FileTextIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  WarningCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import type { MessageView } from "@viq/shared";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { VisualBlock } from "@/components/visuals/visual-block";
import { cn } from "@/lib/utils";
import { CitationChip, displayQuote, pageLabel } from "./citation-chip";
import { ResearchBlock } from "./research-block";
import { RichText } from "./rich-text";
import { DoneSteps } from "./thinking";
import type { SourceSelection } from "./types";

export function UserMessage({ content }: { content: string }) {
  return (
    <div className="flex justify-end animate-in fade-in-0 motion-reduce:animate-none">
      <p
        dir="auto"
        className="max-w-[85%] rounded-3xl bg-muted px-4 py-2.5 whitespace-pre-wrap text-foreground"
      >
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
    <ul className="mt-2 grid grid-cols-1 gap-1.5 animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
      {message.citations.map((c) => {
        const isActive = active === `${message.id}:${c.marker}`;
        const ok = c.verified && !c.deleted;
        return (
          <li key={c.marker} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect({ kind: "citation", messageId: message.id, citation: c })}
              className={cn(
                "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
                isActive && "bg-primary-soft/60 hover:bg-primary-soft/60",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 grid h-[1.3rem] min-w-[1.3rem] shrink-0 place-items-center rounded-full px-1.5 text-sm leading-none font-medium",
                  ok ? "bg-muted text-muted-foreground" : "bg-warning/15 text-warning",
                )}
              >
                {c.marker}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 flex-wrap items-center gap-x-2">
                  <span className="truncate font-medium">
                    {c.documentTitle ?? "Deleted document"}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {[c.versionNo ? `v${c.versionNo}` : null, pageLabel(c.page, c.pageEnd)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                {c.quote ? (
                  <span className="mt-0.5 line-clamp-2 block text-muted-foreground">
                    "{displayQuote(c.quote)}"
                  </span>
                ) : null}
                <span className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
                  {c.deleted ? (
                    <span className="text-muted-foreground">Source deleted</span>
                  ) : c.verified ? (
                    <span className="flex items-center gap-1 text-success">
                      <CheckCircleIcon weight="fill" className="size-3.5" /> Quote found in the
                      source
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-warning">
                      <WarningIcon weight="fill" className="size-3.5" /> Not found word for word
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
  );
}

/** Up to three next questions, one line each, under the latest answer. */
export function FollowUps({
  questions,
  onPick,
  disabled,
}: {
  questions: string[];
  onPick: (q: string) => void;
  disabled?: boolean;
}) {
  if (!questions.length) return null;
  return (
    <ul
      aria-label="Suggested follow-up questions"
      className="mt-5 divide-y border-y animate-in fade-in-0 duration-500 motion-reduce:animate-none"
    >
      {questions.slice(0, 3).map((q) => (
        <li key={q}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(q)}
            className="group flex w-full min-w-0 items-center gap-3 px-1 py-2.5 text-left text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
          >
            <ArrowBendDownRightIcon className="size-4 shrink-0 text-subtle-foreground transition-colors group-hover:text-primary" />
            <span className="min-w-0 flex-1 truncate">{q}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function plainText(m: MessageView) {
  const research = m.research
    ? `\n\nBeyond your documents (web):\n${m.research.text.replace(/\s*\[w\d+\]/g, "")}\n${m.research.sources.map((s, i) => `${i + 1}. ${s.url}`).join("\n")}`
    : "";
  return `${m.content}${research}`
    .replace(/\[\d+\]/g, "")
    .replace(/\*\*/g, "")
    .replace(/ +([.,;:])/g, "$1");
}

function Actions({
  message,
  sourcesOpen,
  onToggleSources,
}: {
  message: MessageView;
  sourcesOpen: boolean;
  onToggleSources: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const n = message.citations.length;
  return (
    <div className="mt-3 flex items-center gap-1 text-muted-foreground">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Copy answer"
            onClick={() => {
              navigator.clipboard.writeText(plainText(message)).then(
                () => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                },
                () => toast.error("Couldn't copy. Select the text instead."),
              );
            }}
          >
            {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{copied ? "Copied" : "Copy"}</TooltipContent>
      </Tooltip>
      {n ? (
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={sourcesOpen}
          onClick={onToggleSources}
          className="gap-1.5 text-base text-muted-foreground"
        >
          {n === 1 ? "1 source" : `${n} sources`}
          <CaretDownIcon className={cn("transition-transform", sourcesOpen && "rotate-180")} />
        </Button>
      ) : null}
    </div>
  );
}

export function AssistantMessage({
  message,
  active,
  onSelect,
  onRetry,
  followUps,
}: {
  message: MessageView;
  active: string | null;
  onSelect: (s: SourceSelection) => void;
  onRetry?: () => void;
  /** Rendered under the latest answer only. */
  followUps?: React.ReactNode;
}) {
  const [sourcesOpen, setSourcesOpen] = useState(false);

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
      <div className="animate-in fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
        {message.steps ? <DoneSteps steps={message.steps} outcome="abstained" /> : null}
        <div className="flex gap-3">
          <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <MagnifyingGlassIcon weight="bold" className="size-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {message.mode === "research" ? "Not in your documents" : "No answer, on purpose"}
            </p>
            <p className="mt-0.5 text-muted-foreground">{message.content}</p>
            {message.closest.length ? (
              <ul className="mt-3 grid min-w-0 grid-cols-1 gap-1">
                {message.closest.map((s) => (
                  <li key={s.chunkId} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelect({ kind: "passage", chunkId: s.chunkId })}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
                        active === `p:${s.chunkId}` && "bg-primary-soft/60",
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
        </div>
        {message.research ? <ResearchBlock research={message.research} /> : null}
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
      {message.steps ? <DoneSteps steps={message.steps} outcome="answered" /> : null}
      <div className="leading-7">
        <RichText
          text={message.content}
          citations={message.citations}
          activeMarker={activeMarker}
          onCite={(c) => onSelect({ kind: "citation", messageId: message.id, citation: c })}
        />
      </div>
      {message.visual ? (
        <VisualBlock
          className="mt-4"
          visual={message.visual}
          renderRef={(item) => {
            const c = message.citations.find((x) => x.marker === item.marker);
            return c ? (
              <CitationChip
                citation={c}
                active={activeMarker === c.marker}
                onSelect={() => onSelect({ kind: "citation", messageId: message.id, citation: c })}
              />
            ) : null;
          }}
        />
      ) : null}
      {message.research ? <ResearchBlock research={message.research} /> : null}
      <Actions
        message={message}
        sourcesOpen={sourcesOpen}
        onToggleSources={() => setSourcesOpen((o) => !o)}
      />
      {sourcesOpen ? <SourcesList message={message} active={active} onSelect={onSelect} /> : null}
      {followUps}
    </div>
  );
}
