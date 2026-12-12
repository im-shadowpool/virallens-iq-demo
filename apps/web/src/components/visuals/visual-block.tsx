"use client";

import type { Visual, VisualItem } from "@viq/shared";
import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Small infographics for answers and notes. One series, one accent (primary), values in text
 * colours, so identity never rests on colour. Every item shows where it comes from: a citation
 * chip in answers, a page in notes (`renderRef`). The figures were checked against that source
 * on the server before they got here.
 */
type Props = {
  visual: Visual;
  renderRef: (item: VisualItem) => ReactNode;
  className?: string;
};

/** One column per figure, so no empty cell shows the grey divider colour behind the grid. */
const STAT_COLUMNS = [
  "grid-cols-1",
  "grid-cols-2",
  "grid-cols-1 sm:grid-cols-3",
  "grid-cols-2 sm:grid-cols-4",
];

function Stats({ visual, renderRef }: Props) {
  const items = visual.items.slice(0, STAT_COLUMNS.length);
  return (
    <dl
      className={cn(
        "grid gap-px overflow-hidden rounded-xl bg-border",
        STAT_COLUMNS[items.length - 1],
      )}
    >
      {items.map((it) => (
        <div key={`${it.label}-${it.display}`} className="flex flex-col gap-1 bg-card p-4">
          <dt className="text-sm text-muted-foreground">{it.label}</dt>
          <dd className="text-2xl font-semibold tracking-tight break-words">{it.display}</dd>
          {it.detail ? <dd className="text-sm text-muted-foreground">{it.detail}</dd> : null}
          <dd className="mt-auto pt-1">{renderRef(it)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Bars({ visual, renderRef }: Props) {
  const max = Math.max(...visual.items.map((i) => i.value ?? 0), 0) || 1;
  return (
    <ul className="space-y-3">
      {visual.items.map((it) => {
        const pct = Math.max(1.5, ((it.value ?? 0) / max) * 100);
        return (
          <li
            key={`${it.label}-${it.display}`}
            className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 sm:grid-cols-[minmax(0,12rem)_1fr]"
          >
            <span className="truncate text-muted-foreground" title={it.label}>
              {it.label}
            </span>
            <span className="flex min-w-0 items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  {/* Hit target taller than the mark; the bar grows from a square baseline. */}
                  <button
                    type="button"
                    aria-label={`${it.label}: ${it.display}`}
                    className="flex h-6 min-w-0 flex-1 cursor-default items-center rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span
                      className="bar-grow h-3.5 rounded-r-[4px] bg-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {it.label}: {it.display}
                  {it.detail ? ` · ${it.detail}` : ""}
                </TooltipContent>
              </Tooltip>
              <span className="shrink-0 font-medium tabular-nums">{it.display}</span>
              <span className="shrink-0">{renderRef(it)}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Timeline({ visual, renderRef }: Props) {
  return (
    <ol className="relative ml-1.5 space-y-4 border-l-2 border-border pl-5">
      {visual.items.map((it) => (
        <li key={`${it.display}-${it.label}`} className="relative">
          <span
            aria-hidden
            className="absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full bg-primary ring-2 ring-card"
          />
          <p className="font-semibold">{it.display}</p>
          <p className="flex flex-wrap items-center gap-x-1.5">
            <span>{it.label}</span>
            {renderRef(it)}
          </p>
          {it.detail ? <p className="text-sm text-muted-foreground">{it.detail}</p> : null}
        </li>
      ))}
    </ol>
  );
}

function Steps({ visual, renderRef }: Props) {
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {visual.items.map((it, i) => (
        <li key={`${it.label}-${it.display}`} className="flex gap-3 rounded-xl bg-muted/50 p-3.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
            {i + 1}
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-1.5 font-medium">
              {it.label}
              {renderRef(it)}
            </span>
            {it.detail ? (
              <span className="mt-0.5 block text-muted-foreground">{it.detail}</span>
            ) : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

const KIND_LABEL: Record<Visual["type"], string> = {
  stats: "Key figures",
  bar: "Comparison",
  timeline: "Timeline",
  steps: "Steps",
};

export function VisualBlock(props: Props) {
  const { visual, className } = props;
  return (
    <figure
      className={cn(
        "rounded-2xl border bg-card p-4 animate-in fade-in-0 motion-reduce:animate-none sm:p-5",
        className,
      )}
    >
      <figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-semibold">{visual.title}</span>
        <span className="text-sm text-muted-foreground">
          {KIND_LABEL[visual.type]}
          {visual.type === "bar" && visual.unit ? ` · ${visual.unit}` : ""}
        </span>
      </figcaption>
      {visual.type === "stats" ? (
        <Stats {...props} />
      ) : visual.type === "bar" ? (
        <Bars {...props} />
      ) : visual.type === "timeline" ? (
        <Timeline {...props} />
      ) : (
        <Steps {...props} />
      )}
    </figure>
  );
}
