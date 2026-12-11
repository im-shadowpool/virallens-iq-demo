"use client";

import {
  ArrowBendDownRightIcon,
  ArrowUpIcon,
  MicrophoneIcon,
  SealCheckIcon,
  TranslateIcon,
} from "@phosphor-icons/react/ssr";
import type { CSSProperties, ReactNode } from "react";
import { useRef } from "react";
import { Cite } from "@/components/site/paper";
import { gsap, MQ, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ANSWER, FOLLOW_UPS, QUESTION } from "./samples";

type Step = { title: string; body: string; frame: ReactNode };

const d = (n: number) => ({ "--d": n }) as CSSProperties;

const STEPS: Step[] = [
  {
    title: "Ask in plain words",
    body: "Type, or speak if your browser supports it. Documents mode answers only from your files. Research mode adds a separate web section, clearly labelled.",
    frame: <AskFrame />,
  },
  {
    title: "Search two ways",
    body: "By meaning, and by exact words like names and numbers. Each search returns its top 30 passages, from current versions only, and the two lists are merged.",
    frame: <SearchFrame />,
  },
  {
    title: "Keep what answers",
    body: "The top 16 passages are graded from 0 to 3. Only 2s and 3s go forward, at most 6. If none make it, you get no answer instead of a guess.",
    frame: <GradeFrame />,
  },
  {
    title: "Quote, then verify",
    body: "The answer is written from those passages alone, with an exact quote behind every [n]. Each quote is searched for in its passage. If fewer than half are found, the answer is withheld.",
    frame: <CheckFrame />,
  },
  {
    title: "Arrives checked",
    body: "About 5 seconds later you see the answer, already verified, with up to three follow-up questions the same passages can answer.",
    frame: <FollowFrame />,
  },
];

/**
 * How an answer gets checked: five steps on one pinned stage (large screens). Scrolling moves
 * between steps; each step snaps in whole so the stage never shows half of two states. Phones and
 * reduced motion get the steps as a list, every frame in its finished state.
 */
export function AnswerScene() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        const el = root.current;
        const track = el?.querySelector<HTMLElement>("[data-steps-track]");
        const stage = el?.querySelector<HTMLElement>("[data-steps]");
        if (!el || !track || !stage) return;
        const frames = stage.querySelectorAll<HTMLElement>("[data-frame]");
        const items = stage.querySelectorAll<HTMLElement>("[data-stepitem]");
        let current = -1;
        const show = (i: number) => {
          if (i === current) return;
          current = i;
          for (const f of frames) f.toggleAttribute("data-active", Number(f.dataset.frame) === i);
          items.forEach((f, k) => {
            f.toggleAttribute("data-active", k === i);
          });
        };
        stage.setAttribute("data-live", "");
        show(0);
        gsap.fromTo(
          "[data-steps-fill]",
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: track,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
              onUpdate: (self) =>
                show(Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length))),
            },
          },
        );
        return () => {
          stage.removeAttribute("data-live");
          for (const f of [...frames, ...items]) f.removeAttribute("data-active");
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="check-title" className="relative bg-cream">
      <div className="mx-auto max-w-[1280px] px-5 pt-28 md:px-10 md:pt-36">
        <h2
          id="check-title"
          className="max-w-[16ch] font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
        >
          How an answer gets checked.
        </h2>
        <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-ink-soft">
          Three checks run in code before you read a word: the passages are graded, the writer may
          say there isn't enough, and every quote is looked up in its source.
        </p>
      </div>

      <div data-steps-track className="relative stage:h-[520svh]">
        <div
          data-steps
          className="top-0 mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-12 px-5 pt-16 pb-28 md:px-10 stage:sticky stage:h-[100svh] stage:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] stage:items-center stage:gap-16 stage:py-0"
        >
          <div>
            <ol className="relative flex flex-col gap-14 stage:gap-5 stage:pl-8">
              <span
                aria-hidden
                className="absolute top-1 bottom-1 left-0 hidden w-px bg-ink/12 stage:block"
              >
                <span data-steps-fill className="absolute inset-0 origin-top bg-indigo" />
              </span>
              {STEPS.map((s, i) => (
                <li key={s.title} data-stepitem className="relative">
                  <p className="flex items-baseline gap-3">
                    <span className="font-mono text-sm text-indigo tabular-nums">0{i + 1}</span>
                    <span className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
                      {s.title}
                    </span>
                  </p>
                  <p className="mt-2 max-w-[46ch] leading-relaxed text-ink-soft stage:sr-only">
                    {s.body}
                  </p>
                  {/* Phones and reduced motion: the frame sits under its own step. */}
                  <div aria-hidden className="mt-6 stage:hidden">
                    {s.frame}
                  </div>
                </li>
              ))}
            </ol>
            {/* Large screens: the active step's caption, under the list. */}
            <div aria-hidden className="mt-10 hidden min-h-[7.5rem] pl-8 stage:grid">
              {STEPS.map((s, i) => (
                <p
                  key={s.title}
                  data-frame={i}
                  className="col-start-1 row-start-1 max-w-[44ch] text-lg leading-relaxed text-ink-soft"
                >
                  {s.body}
                </p>
              ))}
            </div>
          </div>

          <div aria-hidden className="relative hidden h-[560px] stage:grid">
            <div
              aria-hidden
              className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,rgb(124_42_232/0.12),transparent)]"
            />
            {STEPS.map((s, i) => (
              <div
                key={s.title}
                data-frame={i}
                className="relative col-start-1 row-start-1 flex items-center justify-center"
              >
                {s.frame}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* Frames. Elements marked data-in / data-bar / data-draw play in when their frame becomes active
   (CSS in site.css); everywhere else they simply render finished. */

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "w-full max-w-[560px] rounded-[18px] bg-sheet p-5 text-ink shadow-[var(--shadow-sheet-lift)] ring-1 ring-ink/8 md:p-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

function AskFrame() {
  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex rounded-[10px] bg-cream-deep p-1 text-sm">
          <span className="rounded-[7px] bg-sheet px-3 py-1.5 font-medium text-ink shadow-[0_1px_2px_rgb(20_17_42/0.1)]">
            Documents
          </span>
          <span className="px-3 py-1.5 text-ink-soft">Research</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm text-ink-soft">
          <TranslateIcon className="size-4" /> English
        </span>
      </div>
      <p data-in style={d(0)} className="mt-6 min-h-[3.5rem] text-xl leading-snug text-ink">
        {QUESTION}
        <span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.18em] bg-indigo" />
      </p>
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-ink/10 pt-4">
        <span className="text-sm text-ink-soft">Tenancy 2026 · 3 files</span>
        <span className="flex gap-2">
          <span className="grid size-10 place-items-center rounded-full bg-cream-deep text-ink">
            <MicrophoneIcon className="size-5" />
          </span>
          <span className="grid size-10 place-items-center rounded-full bg-indigo text-cream">
            <ArrowUpIcon weight="bold" className="size-5" />
          </span>
        </span>
      </div>
    </Panel>
  );
}

const MEANING = ["4. Late Payment", "3. Rent", "4. Late fee table", "9. Ending the Lease"];
const WORDS = ["4. Late fee table", "4. Late Payment", "3. Rent", "6. Utilities"];

function SearchFrame() {
  return (
    <Panel>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 sm:gap-4">
        {[
          ["By meaning", MEANING],
          ["By exact words", WORDS],
        ].map(([label, rows], c) => (
          <div key={label as string}>
            <p className="font-mono text-sm text-ink-soft">{label}</p>
            <ol className="mt-3 flex flex-col gap-2">
              {(rows as string[]).map((r, i) => (
                <li
                  key={r}
                  data-in
                  style={d(i + c * 2)}
                  className="flex min-w-0 items-center gap-2 rounded-[10px] bg-cream px-3 py-2 text-sm"
                >
                  <span className="font-mono text-ink-soft tabular-nums">{i + 1}</span>
                  <span className="truncate">{r}</span>
                </li>
              ))}
              <li className="px-3 font-mono text-sm text-ink-soft">+ 26 more</li>
            </ol>
          </div>
        ))}
      </div>
      <div
        data-in
        style={d(6)}
        className="mt-5 flex items-center gap-3 rounded-[10px] bg-indigo-soft px-4 py-3 text-indigo"
      >
        <span className="font-mono text-sm">Merged</span>
        <span className="truncate text-sm">4. Late Payment, 4. Late fee table, 3. Rent, ...</span>
      </div>
    </Panel>
  );
}

const GRADES = [
  { label: "4. Late Payment", page: 1, score: 3 },
  { label: "4. Late fee table", page: 1, score: 3 },
  { label: "3. Rent", page: 1, score: 2 },
  { label: "9. Ending the Lease", page: 2, score: 1 },
  { label: "6. Utilities", page: 2, score: 0 },
  { label: "10. EV charging", page: 2, score: 0 },
];

function GradeFrame() {
  return (
    <Panel>
      <ul className="flex flex-col">
        {GRADES.map((g, i) => {
          const kept = g.score >= 2;
          return (
            <li
              key={g.label}
              className={cn(
                "grid grid-cols-[minmax(0,1fr)_88px_56px] items-center gap-3 border-b border-ink/8 py-2.5 last:border-0",
                !kept && "text-ink-soft",
              )}
            >
              <span className="truncate">
                {g.label} <span className="font-mono text-sm text-ink-soft">p. {g.page}</span>
              </span>
              <span className="relative h-2 rounded-full bg-ink/8">
                <span
                  data-bar
                  style={{ ...d(i), width: `${(g.score / 3) * 100}%` }}
                  className={cn(
                    "absolute inset-y-0 left-0 rounded-full",
                    kept ? "bg-indigo" : "bg-ink/25",
                  )}
                />
              </span>
              <span
                className={cn(
                  "text-right font-mono text-sm tabular-nums",
                  kept ? "text-indigo" : "text-ink-soft",
                )}
              >
                {g.score}/3
              </span>
            </li>
          );
        })}
      </ul>
      <p data-in style={d(6)} className="mt-4 text-sm text-ink-soft">
        16 graded · <span className="font-medium text-indigo">3 kept</span> · at most 6 go forward
      </p>
    </Panel>
  );
}

const QUOTES = [
  { n: 1, text: "late fee of $75 for each day it remains unpaid", page: 1 },
  { n: 2, text: "up to a maximum of $600 per month", page: 1 },
];

function Tick({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0 text-indigo" aria-hidden>
      <circle cx="12" cy="12" r="11" className="fill-indigo-soft" />
      <path
        data-draw
        pathLength={1}
        style={d(i * 3)}
        d="M7 12.5l3.2 3.2L17 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckFrame() {
  return (
    <Panel>
      <p className="text-lg leading-snug font-medium">
        $75 for each day the rent stays unpaid
        <Cite n={1} /> after the fifth business day, up to $600 a month.
        <Cite n={2} />
      </p>
      <ul className="mt-5 flex flex-col gap-2.5">
        {QUOTES.map((q, i) => (
          <li
            key={q.n}
            data-in
            style={d(i * 3)}
            className="flex items-center gap-3 rounded-[10px] bg-cream px-3 py-2.5"
          >
            <Cite n={q.n} />
            <span className="min-w-0 flex-1 font-paper leading-snug">"{q.text}"</span>
            <span className="font-mono text-sm text-ink-soft">p. {q.page}</span>
            <Tick i={i} />
          </li>
        ))}
      </ul>
      <p
        data-in
        style={d(7)}
        className="mt-5 flex items-center gap-2 border-t border-ink/10 pt-4 text-sm text-ink-soft"
      >
        <SealCheckIcon weight="fill" className="size-5 text-indigo" />2 of 2 quotes found word for
        word in harbor-lease-v2.pdf
      </p>
    </Panel>
  );
}

function FollowFrame() {
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-3">
      <div className="rounded-[18px] bg-sheet p-5 text-ink shadow-[var(--shadow-sheet-lift)] ring-1 ring-ink/8 md:p-6">
        <p className="text-ink-soft">{QUESTION}</p>
        <p className="mt-2 text-lg leading-snug font-medium">
          {ANSWER}
          <Cite n={1} />
        </p>
        <p className="mt-4 flex items-center gap-2 border-t border-ink/10 pt-3 text-sm text-ink-soft">
          <SealCheckIcon weight="fill" className="size-5 text-indigo" />
          Checked · about 5 seconds
        </p>
      </div>
      {FOLLOW_UPS.map((f, i) => (
        <p
          key={f}
          data-in
          style={d(i + 2)}
          className="ml-6 flex items-center gap-2.5 rounded-[14px] bg-sheet/70 px-4 py-3 text-ink ring-1 ring-ink/10"
        >
          <ArrowBendDownRightIcon className="size-5 shrink-0 text-indigo" />
          {f}
        </p>
      ))}
    </div>
  );
}
