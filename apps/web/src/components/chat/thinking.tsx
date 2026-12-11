"use client";

import { CaretDownIcon, CheckIcon, SparkleIcon } from "@phosphor-icons/react";
import { CHAT_STAGES, type ChatStage, type MessageSteps } from "@viq/shared";
import { useState } from "react";
import { cn } from "@/lib/utils";

const LIVE: Record<ChatStage, string> = {
  understanding: "Understanding your question",
  searching: "Searching your documents",
  ranking: "Picking the passages that answer it",
  writing: "Writing the answer",
  checking: "Checking every quote word for word",
  researching: "Researching beyond your documents on the web",
};

function StepList({
  items,
}: {
  items: { label: string; detail?: string; state: "done" | "now" | "next" }[];
}) {
  return (
    <ol className="mt-2 ml-2 space-y-2 border-l pl-4">
      {items.map((s) => (
        <li
          key={s.label}
          className={cn("flex items-start gap-2.5", s.state === "next" && "opacity-45")}
        >
          <span
            className={cn(
              "mt-1 grid size-4 shrink-0 place-items-center rounded-full",
              s.state === "done"
                ? "bg-primary text-primary-foreground"
                : "border border-primary/60",
            )}
          >
            {s.state === "done" ? <CheckIcon weight="bold" className="size-2.5" /> : null}
            {s.state === "now" ? <span className="size-1.5 rounded-full bg-primary" /> : null}
          </span>
          <span className="min-w-0">
            <span className={s.state === "now" ? "text-shimmer" : undefined}>{s.label}</span>
            {s.detail ? (
              <span className="block text-sm text-muted-foreground">{s.detail}</span>
            ) : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * Live progress while an answer is produced: one line whose text slides in from the left at
 * each stage (each stage is real work on the server). Click to see every step.
 */
export function LiveSteps({ stage, research }: { stage: ChatStage | null; research?: boolean }) {
  const [open, setOpen] = useState(false);
  const at = stage ? CHAT_STAGES.indexOf(stage) : 0;
  const current = CHAT_STAGES[at] ?? "understanding";
  return (
    <div role="status" aria-live="polite">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="group flex max-w-full items-center gap-2 rounded-lg py-1 text-left focus-visible:outline-2 focus-visible:outline-ring"
      >
        <SparkleIcon
          weight="fill"
          className="size-4 shrink-0 animate-pulse text-primary motion-reduce:animate-none"
        />
        <span key={current} className="text-shimmer step-enter truncate">
          {LIVE[current]}
        </span>
        <CaretDownIcon
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <StepList
          items={CHAT_STAGES.filter((s) => research || s !== "researching").map((s, i) => ({
            label: LIVE[s],
            state: i < at ? "done" : i === at ? "now" : "next",
          }))}
        />
      ) : null}
    </div>
  );
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The same line after the answer arrived: a one-line summary that opens into what was done. */
export function DoneSteps({
  steps,
  outcome,
}: {
  steps: MessageSteps;
  outcome: "answered" | "abstained";
}) {
  const [open, setOpen] = useState(false);
  const answered = outcome === "answered";
  const summary = answered
    ? `Checked ${steps.verified} of ${plural(steps.quotes, "quote")} · ${seconds(steps.ms)}`
    : `Searched ${plural(steps.searched, "passage")} · ${seconds(steps.ms)}`;
  const items = [
    {
      label: "Understood your question",
      detail: steps.rewritten ? "Rewrote the follow-up so it stands on its own" : undefined,
    },
    { label: "Searched your documents", detail: `Found ${plural(steps.searched, "passage")}` },
    {
      label: "Picked the passages that answer it",
      detail:
        steps.relevant > 0
          ? `${steps.relevant} relevant enough to use`
          : "None answered the question, so no answer was written",
    },
    ...(answered || steps.quotes > 0
      ? [
          { label: "Wrote the answer from those passages only" },
          {
            label: "Checked every quote word for word",
            detail: `${steps.verified} of ${plural(steps.quotes, "quote")} found in the source`,
          },
        ]
      : []),
  ].map((i) => ({ ...i, state: "done" as const }));

  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-lg py-1 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <CheckIcon weight="bold" className="size-3.5 text-success" />
        {summary}
        <CaretDownIcon className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open ? <StepList items={items} /> : null}
    </div>
  );
}
