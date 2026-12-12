"use client";

import {
  ArrowBendDownRightIcon,
  ArrowClockwiseIcon,
  CaretDownIcon,
  CheckCircleIcon,
  CheckIcon,
  CopyIcon,
  FileTextIcon,
  GlobeHemisphereWestIcon,
  MagnifyingGlassIcon,
  SpeakerHighIcon,
  StopIcon,
  TrashIcon,
  WarningCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import type { MessageView } from "@viq/shared";
import { useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Collapse } from "@/components/ui/collapse";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { VisualBlock } from "@/components/visuals/visual-block";
import { useReadAloud } from "@/hooks/use-read-aloud";
import { cn } from "@/lib/utils";
import { CitationChip, displayQuote, pageLabel } from "./citation-chip";
import { ResearchBlock } from "./research-block";
import { RichText } from "./rich-text";
import { DoneSteps } from "./thinking";
import type { SourceSelection } from "./types";

/**
 * A question in the thread. When `from` is given (it was just sent), it rises out of the
 * question box to its place, so you can see where your words went.
 */
export function UserMessage({ content, from }: { content: string; from?: DOMRect | null }) {
  const bubble = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = bubble.current;
    if (!el || !from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.style.opacity = "0";
    // Measure after the thread has scrolled to the new message (parent effects run later).
    const raf = requestAnimationFrame(() => {
      const to = el.getBoundingClientRect();
      const dx = Math.min(0, from.right - 56 - to.right);
      const dy = from.top + 8 - to.top;
      el.style.opacity = "";
      el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(0.94)`, opacity: 0.35 },
          { opacity: 1, offset: 0.45 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 650, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
      );
    });
    return () => cancelAnimationFrame(raf);
  }, [from]);
  return (
    <div className="flex justify-end">
      <p
        ref={bubble}
        dir="auto"
        className="max-w-[85%] origin-bottom-right rounded-3xl bg-muted px-4 py-2.5 whitespace-pre-wrap text-foreground"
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
    <ul className="grid grid-cols-1 gap-1.5 pt-2">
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
    <ul aria-label="Suggested follow-up questions" className="mt-5 divide-y border-y">
      {questions.slice(0, 3).map((q, i) => (
        <li key={q} className="answer-in" style={{ "--i": i + 3 } as React.CSSProperties}>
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
  const voice = useReadAloud(message.id, plainText(message));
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
      {voice.supported ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={voice.speaking ? "Stop reading" : "Read aloud"}
              aria-pressed={voice.speaking}
              onClick={voice.toggle}
              className={cn(voice.speaking && "text-primary")}
            >
              {voice.speaking ? <StopIcon weight="fill" /> : <SpeakerHighIcon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{voice.speaking ? "Stop" : "Read aloud"}</TooltipContent>
        </Tooltip>
      ) : null}
      {n ? (
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={sourcesOpen}
          onClick={onToggleSources}
          className="gap-1.5 text-base text-muted-foreground"
        >
          {n === 1 ? "1 source" : `${n} sources`}
          <CaretDownIcon
            className={cn(
              "transition-transform duration-300 ease-out-expo",
              sourcesOpen && "rotate-180",
            )}
          />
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
  fresh = false,
  streamed = false,
  onSearchWeb,
  searchingWeb = false,
}: {
  message: MessageView;
  /** Just arrived: the parts fade in from a soft blur, one after another. */
  fresh?: boolean;
  /** Its text was already on screen while it was written, so the text doesn't fade in again. */
  streamed?: boolean;
  /** Not in the documents: offer to look on the web (only when web search is available). */
  onSearchWeb?: () => void;
  searchingWeb?: boolean;
  active: string | null;
  onSelect: (s: SourceSelection) => void;
  onRetry?: () => void;
  /** Rendered under the latest answer only. */
  followUps?: React.ReactNode;
}) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const enter = (i: number) =>
    fresh ? { className: "answer-in", style: { "--i": i } as React.CSSProperties } : {};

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
      <div {...enter(0)}>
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
        {message.research ? (
          <ResearchBlock research={message.research} />
        ) : onSearchWeb ? (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-dashed bg-muted/30 p-4">
            <GlobeHemisphereWestIcon weight="duotone" className="size-5 shrink-0 text-primary" />
            <div className="min-w-[12rem] flex-1">
              <p className="font-medium">Search outside your documents?</p>
              <p className="text-muted-foreground">
                I can look this up on the web. Web results are shown separately and aren't checked
                against your files.
              </p>
            </div>
            <Button variant="outline" onClick={onSearchWeb} disabled={searchingWeb}>
              {searchingWeb ? (
                <>
                  <Spinner />
                  Searching the web
                </>
              ) : (
                <>
                  <GlobeHemisphereWestIcon /> Search the web
                </>
              )}
            </Button>
          </div>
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
    <div>
      {message.steps ? (
        <div {...enter(0)}>
          <DoneSteps steps={message.steps} outcome="answered" />
        </div>
      ) : null}
      <div className="leading-7" {...(streamed ? {} : enter(1))}>
        <RichText
          text={message.content}
          citations={message.citations}
          activeMarker={activeMarker}
          onCite={(c) => onSelect({ kind: "citation", messageId: message.id, citation: c })}
        />
      </div>
      {message.visual ? (
        <div {...enter(2)}>
          <VisualBlock
            className="mt-4"
            visual={message.visual}
            renderRef={(item) => {
              const c = message.citations.find((x) => x.marker === item.marker);
              return c ? (
                <CitationChip
                  citation={c}
                  active={activeMarker === c.marker}
                  onSelect={() =>
                    onSelect({ kind: "citation", messageId: message.id, citation: c })
                  }
                />
              ) : null;
            }}
          />
        </div>
      ) : null}
      {message.research ? (
        <div {...enter(3)}>
          <ResearchBlock research={message.research} />
        </div>
      ) : null}
      <div {...enter(3)}>
        <Actions
          message={message}
          sourcesOpen={sourcesOpen}
          onToggleSources={() => setSourcesOpen((o) => !o)}
        />
      </div>
      <Collapse open={sourcesOpen}>
        <SourcesList message={message} active={active} onSelect={onSelect} />
      </Collapse>
      {followUps}
    </div>
  );
}
