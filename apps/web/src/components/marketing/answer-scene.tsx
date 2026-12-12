import {
  ArrowBendDownRightIcon,
  ArrowUpIcon,
  MicrophoneIcon,
  SealCheckIcon,
  TranslateIcon,
} from "@phosphor-icons/react/ssr";
import type { CSSProperties, ReactNode } from "react";
import { Cite } from "@/components/site/paper";
import { cn } from "@/lib/utils";
import { ANSWER, FOLLOW_UPS, PAPER, QUESTION } from "./samples";

type Step = { title: string; body: string; frame: ReactNode; wide?: boolean };

const d = (n: number) => ({ "--d": n }) as CSSProperties;

const STEPS: Step[] = [
  {
    title: "Ask in plain words",
    body: "Type, or speak. Documents mode answers only from your files; Research mode adds a separate, labelled web section.",
    frame: <AskFrame />,
  },
  {
    title: "Search two ways",
    body: "By meaning, and by exact words like names and numbers. Top 30 from each, current versions only, merged.",
    frame: <SearchFrame />,
  },
  {
    title: "Keep what answers",
    body: "The top 16 passages are graded 0 to 3. Only 2s and 3s go on. If none do, you get no answer instead of a guess.",
    frame: <GradeFrame />,
  },
  {
    title: "Quote, then verify",
    body: "Every [n] carries an exact quote, and each quote is looked up in its passage. If fewer than half are found, the answer is withheld.",
    frame: <CheckFrame />,
    wide: true,
  },
  {
    title: "Arrives checked",
    body: "About 5 seconds later: the answer, already verified, with follow-ups the same passages can answer.",
    frame: <FollowFrame />,
    wide: true,
  },
];

/**
 * How an answer gets checked: five steps as cards in a grid. Each card's frame renders finished;
 * hovering a card (mouse, motion allowed) replays it, so the step is shown happening. The rules
 * live in site.css under "Hover-play cards".
 */
export function AnswerScene() {
  return (
    <section aria-labelledby="check-title" className="relative bg-cream-deep py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[760px]">
            <p className="font-mono text-sm tracking-[0.06em] text-indigo uppercase">
              Under the hood
            </p>
            <h2
              id="check-title"
              className="mt-4 font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
            >
              How an answer gets checked.
            </h2>
          </div>
          <p className="max-w-[40ch] text-lg leading-relaxed text-ink-soft md:text-right">
            Three checks run in code before you read a word. Hover a step to watch it run.
          </p>
        </div>

        <ol className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-4 md:mt-16 md:grid-cols-2 lg:grid-cols-6">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className={cn(
                "play group flex flex-col rounded-[18px] bg-sheet p-6 text-ink ring-1 ring-ink/8 transition-[box-shadow,transform] duration-500 ease-(--ease-expo) hover:shadow-[var(--shadow-sheet-lift)] md:p-7",
                s.wide ? "lg:col-span-3" : "lg:col-span-2",
                i === 4 && "md:col-span-2 lg:col-span-3",
              )}
            >
              <p className="font-mono text-sm text-indigo tabular-nums">0{i + 1}</p>
              <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em]">
                {s.title}
              </h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
              <div
                aria-hidden
                className="mt-6 flex flex-1 items-center rounded-[14px] bg-cream p-4 sm:p-5"
              >
                {s.frame}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* Frames: compact versions of the app's own screens. data-in / data-grow / data-draw replay on
   hover; everywhere else they simply render finished. */

function AskFrame() {
  return (
    <div className="w-full rounded-[14px] bg-sheet p-4 ring-1 ring-ink/8">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex rounded-[10px] bg-cream-deep p-1 text-sm">
          <span className="rounded-[7px] bg-sheet px-2.5 py-1 font-medium shadow-[0_1px_2px_rgb(20_17_42/0.1)]">
            Documents
          </span>
          <span className="px-2.5 py-1 text-ink-soft">Research</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm text-ink-soft">
          <TranslateIcon className="size-4" /> English
        </span>
      </div>
      <p data-in style={d(1)} className="mt-4 min-h-[3.25rem] leading-snug">
        {QUESTION}
        <span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.18em] bg-indigo" />
      </p>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
        <span className="truncate text-sm text-ink-soft">Thesis research · 4 files</span>
        <span className="flex gap-2">
          <span className="grid size-9 place-items-center rounded-full bg-cream-deep">
            <MicrophoneIcon className="size-4.5" />
          </span>
          <span
            data-in
            style={d(3)}
            className="grid size-9 place-items-center rounded-full bg-indigo text-cream"
          >
            <ArrowUpIcon weight="bold" className="size-4.5" />
          </span>
        </span>
      </div>
    </div>
  );
}

const MEANING = ["Sleep duration", "Abstract", "Table 2"];
const WORDS = ["Table 2", "Sleep duration", "Bedtime"];

function SearchFrame() {
  return (
    <div className="w-full">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
        {(
          [
            ["By meaning", MEANING],
            ["By exact words", WORDS],
          ] as const
        ).map(([label, rows], c) => (
          <div key={label}>
            <p className="font-mono text-sm text-ink-soft">{label}</p>
            <ol className="mt-2 flex flex-col gap-1.5">
              {rows.map((r, i) => (
                <li
                  key={r}
                  data-in
                  style={d(i + c * 2)}
                  className="flex min-w-0 items-center gap-2 rounded-[10px] bg-sheet px-2.5 py-1.5 text-sm ring-1 ring-ink/6"
                >
                  <span className="font-mono text-ink-soft tabular-nums">{i + 1}</span>
                  <span className="truncate">{r}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <p
        data-in
        style={d(6)}
        className="mt-3 truncate rounded-[10px] bg-indigo-soft px-3 py-2 text-sm text-indigo"
      >
        <span className="font-mono">Merged</span> · Sleep duration, Table 2, ...
      </p>
    </div>
  );
}

const GRADES = [
  { label: "3.2 Sleep duration", page: 6, score: 3 },
  { label: "Table 2. Outcomes", page: 7, score: 3 },
  { label: "3.4 Bedtime", page: 7, score: 2 },
  { label: "4. Discussion", page: 9, score: 1 },
  { label: "2.3 Funding", page: 4, score: 0 },
];

function GradeFrame() {
  return (
    <div className="w-full">
      <ul className="flex flex-col">
        {GRADES.map((g, i) => {
          const kept = g.score >= 2;
          return (
            <li
              key={g.label}
              className={cn(
                "grid grid-cols-[minmax(0,1fr)_64px_36px] items-center gap-3 border-b border-ink/8 py-2 text-sm last:border-0",
                !kept && "text-ink-soft",
              )}
            >
              <span className="truncate">
                {g.label} <span className="font-mono text-ink-soft">p. {g.page}</span>
              </span>
              <span className="relative h-2 rounded-full bg-ink/8">
                <span
                  data-grow
                  style={{ ...d(i), width: `${(g.score / 3) * 100}%` }}
                  className={cn(
                    "absolute inset-y-0 left-0 rounded-full",
                    kept ? "bg-indigo" : "bg-ink/25",
                  )}
                />
              </span>
              <span
                className={cn(
                  "text-right font-mono tabular-nums",
                  kept ? "text-indigo" : "text-ink-soft",
                )}
              >
                {g.score}/3
              </span>
            </li>
          );
        })}
      </ul>
      <p data-in style={d(6)} className="mt-2 text-sm text-ink-soft">
        16 graded · <span className="font-medium text-indigo">3 kept</span>
      </p>
    </div>
  );
}

const QUOTES = [
  { n: 1, text: PAPER.quote },
  { n: 2, text: "with no change in bedtime" },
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
    <div className="w-full">
      <p className="leading-snug font-medium">
        34 minutes more per night on average
        <Cite n={1} />, and their bedtimes didn't change.
        <Cite n={2} />
      </p>
      <ul className="mt-4 flex flex-col gap-2">
        {QUOTES.map((q, i) => (
          <li
            key={q.n}
            data-in
            style={d(i * 3)}
            className="flex items-center gap-3 rounded-[10px] bg-sheet px-3 py-2.5 ring-1 ring-ink/6"
          >
            <Cite n={q.n} />
            <span className="min-w-0 flex-1 font-paper leading-snug">"{q.text}"</span>
            <span className="hidden font-mono text-sm text-ink-soft sm:inline">
              p. {PAPER.page}
            </span>
            <Tick i={i} />
          </li>
        ))}
      </ul>
      <p data-in style={d(7)} className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
        <SealCheckIcon weight="fill" className="size-5 shrink-0 text-indigo" />2 of 2 quotes found
        word for word
      </p>
    </div>
  );
}

function FollowFrame() {
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="rounded-[14px] bg-sheet p-4 ring-1 ring-ink/8">
        <p className="text-sm text-ink-soft">{QUESTION}</p>
        <p className="mt-1.5 leading-snug font-medium">
          {ANSWER}
          <Cite n={1} />
        </p>
        <p className="mt-3 flex items-center gap-2 border-t border-ink/10 pt-2.5 text-sm text-ink-soft">
          <SealCheckIcon weight="fill" className="size-5 text-indigo" />
          Checked · about 5 seconds
        </p>
      </div>
      {FOLLOW_UPS.slice(0, 2).map((f, i) => (
        <p
          key={f}
          data-in
          style={d(i + 2)}
          className="ml-5 flex items-center gap-2.5 rounded-[12px] bg-sheet/80 px-3.5 py-2.5 text-ink ring-1 ring-ink/10"
        >
          <ArrowBendDownRightIcon className="size-5 shrink-0 text-indigo" />
          {f}
        </p>
      ))}
    </div>
  );
}
