"use client";

import { CaretDownIcon, CheckIcon, SparkleIcon } from "@phosphor-icons/react";
import { CHAT_STAGES, type ChatStage, type MessageSteps } from "@viq/shared";
import { useId, useState } from "react";
import { Collapse } from "@/components/ui/collapse";
import { cn } from "@/lib/utils";

const LIVE: Record<ChatStage, string> = {
  understanding: "Understanding your question",
  searching: "Searching your documents",
  ranking: "Picking the passages that answer it",
  writing: "Writing the answer",
  checking: "Checking every quote word for word",
  researching: "Researching beyond your documents on the web",
};

type Step = { label: string; detail?: string; state: "done" | "now" | "next" };

/**
 * The steps as a light timeline: a hairline down the left, a thin check for finished steps, a
 * soft dot for the one in progress, a faint dot for what's next. Nothing filled or heavy, so it
 * reads as background information next to the answer.
 */
function StepList({ items }: { items: Step[] }) {
  return (
    <ol className="relative mt-2 ml-[7px] space-y-2.5 border-l border-border/80 py-1 pl-5">
      {items.map((s, i) => (
        <li key={s.label} className="relative rise" style={{ "--i": i } as React.CSSProperties}>
          <span
            aria-hidden
            className="absolute top-[0.3rem] -left-[1.72rem] grid size-[15px] place-items-center rounded-full bg-background"
          >
            {s.state === "done" ? (
              <CheckIcon weight="bold" className="size-3 text-success/70" />
            ) : s.state === "now" ? (
              <span className="grid size-[11px] place-items-center rounded-full border border-primary/40">
                <span className="size-[5px] animate-pulse rounded-full bg-primary/80 motion-reduce:animate-none" />
              </span>
            ) : (
              <span className="size-[5px] rounded-full bg-border" />
            )}
          </span>
          <span
            className={cn(
              "block",
              s.state === "done" && "text-muted-foreground",
              s.state === "now" && "text-shimmer",
              s.state === "next" && "text-subtle-foreground/70",
            )}
          >
            {s.label}
          </span>
          {s.detail ? (
            <span className="block text-sm text-subtle-foreground">{s.detail}</span>
          ) : null}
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
  const id = useId();
  const at = stage ? CHAT_STAGES.indexOf(stage) : 0;
  const current = CHAT_STAGES[at] ?? "understanding";
  return (
    <div role="status" aria-live="polite" className="rise">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="group flex max-w-full items-center gap-2 rounded-lg py-1 text-left focus-visible:outline-2 focus-visible:outline-ring"
      >
        <SparkleIcon
          weight="fill"
          className="size-4 shrink-0 animate-pulse text-primary/80 motion-reduce:animate-none"
        />
        <span key={current} className="text-shimmer step-enter truncate">
          {LIVE[current]}
        </span>
        <CaretDownIcon
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform duration-300 ease-out-expo",
            open && "rotate-180",
          )}
        />
      </button>
      <Collapse open={open} id={id}>
        <StepList
          key={open ? "open" : "shut"}
          items={CHAT_STAGES.filter((s) => research || s !== "researching").map((s, i) => ({
            label: LIVE[s],
            state: i < at ? "done" : i === at ? "now" : "next",
          }))}
        />
      </Collapse>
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
  const id = useId();
  const answered = outcome === "answered";
  const summary = answered
    ? `Checked ${steps.verified} of ${plural(steps.quotes, "quote")} · ${seconds(steps.ms)}`
    : `Searched ${plural(steps.searched, "passage")} · ${seconds(steps.ms)}`;
  const items: Step[] = [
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
        aria-controls={id}
        className="flex items-center gap-1.5 rounded-lg py-1 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <CheckIcon weight="bold" className="size-3.5 text-success/70" />
        {summary}
        <CaretDownIcon
          className={cn(
            "size-3.5 transition-transform duration-300 ease-out-expo",
            open && "rotate-180",
          )}
        />
      </button>
      <Collapse open={open} id={id}>
        {/* Remounted on open so the steps come in one after another. */}
        <StepList key={open ? "open" : "shut"} items={items} />
      </Collapse>
    </div>
  );
}
