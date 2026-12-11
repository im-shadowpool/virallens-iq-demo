"use client";

import {
  DownloadSimpleIcon,
  GlobeHemisphereWestIcon,
  ProhibitIcon,
  SealCheckIcon,
} from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { useRef } from "react";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { Cite, Sheet } from "@/components/site/paper";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ANSWER } from "./samples";

type Output = { id: string; label: string; title: string; body: string; visual: ReactNode };

const OUTPUTS: Output[] = [
  {
    id: "notes",
    label: "Notes",
    title: "Notes you can hand in.",
    body: "Short notes, a summary, a study guide or a visual summary, written from your documents with the same citations. Download them as PDF or Word.",
    visual: <NotesVisual />,
  },
  {
    id: "table",
    label: "Tables",
    title: "Comparisons come back as tables.",
    body: "Ask for a comparison and get a table with a Source column, so every row points to the passage it came from.",
    visual: <TableVisual />,
  },
  {
    id: "visual",
    label: "Visuals",
    title: "Charts only from checked figures.",
    body: "Answers and notes can carry stat tiles, bar charts, timelines or steps. An item is shown only if its figure appears in a verified source passage.",
    visual: <VisualVisual />,
  },
  {
    id: "language",
    label: "Languages",
    title: "Ask and read in 11 languages.",
    body: "English, Hindi, Bengali, Telugu, Marathi, Tamil, Gujarati, Kannada, Malayalam, Punjabi and Odia. Quotes stay in the document's own words, so they can still be checked.",
    visual: <LanguageVisual />,
  },
  {
    id: "research",
    label: "Research",
    title: "Research mode, kept apart.",
    body: "Need context from the web? Research mode adds a separate, labelled section with links after the checked answer. Only your question is searched, never your documents' text.",
    visual: <ResearchVisual />,
  },
];

/**
 * What you can take away. The title stays put on large screens while the pieces of paper come up
 * one by one and straighten as they reach the middle, like pages laid on a desk.
 */
export function Outputs() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        for (const [i, el] of gsap.utils.toArray<HTMLElement>("[data-output]").entries()) {
          gsap.fromTo(
            el.querySelector("[data-output-visual]"),
            { rotation: i % 2 ? 3 : -3, y: 60 },
            {
              rotation: 0,
              y: 0,
              ease: "none",
              scrollTrigger: { trigger: el, start: "top 95%", end: "top 40%", scrub: true },
            },
          );
          ScrollTrigger.create({
            trigger: el,
            start: "top 55%",
            end: "bottom 55%",
            onToggle: (self) => {
              if (self.isActive) root.current?.setAttribute("data-output-on", String(i));
            },
          });
        }
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="outputs-title"
      data-output-on="0"
      className="bg-cream py-28 md:py-36"
    >
      <div className="mx-auto grid grid-cols-[minmax(0,1fr)] max-w-[1280px] gap-14 px-5 md:px-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2
            id="outputs-title"
            className="font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
          >
            More than an answer.
          </h2>
          <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-ink-soft">
            The same rules follow everything ViralLens IQ writes for you: it comes from your
            documents, and it says where.
          </p>
          <ol className="mt-10 hidden flex-col gap-2 lg:flex" aria-hidden>
            {OUTPUTS.map((o, i) => (
              <li
                key={o.id}
                data-output-label={i}
                className="flex items-center gap-3 font-mono text-sm text-ink-soft transition-colors duration-300"
              >
                <span className="h-px w-6 bg-current transition-[width] duration-500 ease-(--ease-expo)" />
                {o.label}
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-col gap-24 md:gap-32">
          {OUTPUTS.map((o) => (
            <article key={o.id} data-output aria-labelledby={`out-${o.id}`} className="group">
              <h3
                id={`out-${o.id}`}
                className="font-display text-[clamp(1.75rem,2.6vw,2.4rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-ink"
              >
                {o.title}
              </h3>
              <p className="mt-3 max-w-[52ch] leading-relaxed text-ink-soft">{o.body}</p>
              <div data-output-visual aria-hidden className="mt-8">
                {o.visual}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function NotesVisual() {
  return (
    <div className="relative">
      <Sheet
        className="p-7 transition-transform duration-500 ease-(--ease-expo) group-hover:-translate-y-1"
        header={
          <>
            <span>Lease notes</span>
            <span>Study guide</span>
          </>
        }
        folio="1"
      >
        <p className="font-paper text-xl font-semibold">Money and deadlines</p>
        <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 font-paper text-[16px] leading-relaxed text-ink/85 marker:text-indigo">
          <li>
            Rent is $2,400, due on the first of each month.
            <Cite n={1} />
          </li>
          <li>
            Late after the fifth business day: $75 a day, up to $600 a month.
            <Cite n={2} />
          </li>
          <li>
            Give at least 60 days written notice to end the lease.
            <Cite n={3} />
          </li>
        </ul>
        <p className="mt-5 font-paper font-semibold">Check yourself</p>
        <p className="mt-1 font-paper text-ink/85">What does a returned payment cost?</p>
      </Sheet>
      <div className="mt-4 flex flex-wrap gap-2">
        {["Download PDF", "Download Word"].map((l) => (
          <span
            key={l}
            className="group/dl inline-flex h-11 items-center gap-2 rounded-full bg-sheet px-4 text-ink ring-1 ring-ink/12"
          >
            <AnimatedIcon
              icon={DownloadSimpleIcon}
              motion="drop"
              size={18}
              className="text-indigo"
            />
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

const MONEY = [
  ["Monthly rent", "$2,400", 1],
  ["Late fee", "$75 a day, up to $600 a month", 2],
  ["Returned payment", "$35 once", 2],
  ["Security deposit", "$3,600", 3],
  ["Pet deposit", "$300", 4],
] as const;

function TableVisual() {
  return (
    <Sheet className="p-0 transition-transform duration-500 ease-(--ease-expo) group-hover:-translate-y-1">
      <table className="w-full text-left">
        <thead className="font-mono text-sm text-ink-soft">
          <tr className="border-b border-ink/10">
            <th className="px-5 py-3 font-normal">Item</th>
            <th className="px-5 py-3 font-normal">Amount</th>
            <th className="px-5 py-3 text-right font-normal">Source</th>
          </tr>
        </thead>
        <tbody>
          {MONEY.map(([item, amount, n]) => (
            <tr
              key={item}
              className="border-b border-ink/8 transition-colors duration-200 last:border-0 hover:bg-indigo-soft/50"
            >
              <td className="px-5 py-3 font-medium">{item}</td>
              <td className="px-5 py-3 text-ink/85">{amount}</td>
              <td className="px-5 py-3 text-right">
                <Cite n={n} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Sheet>
  );
}

function VisualVisual() {
  const tiles = [
    ["Rent", "$2,400", "a month"],
    ["Deposit", "$3,600", "once"],
    ["Notice", "60 days", "to end the lease"],
  ];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3">
      {tiles.map(([k, v, unit], i) => (
        <div
          key={k}
          className="rounded-[16px] bg-sheet p-5 shadow-[var(--shadow-sheet)] ring-1 ring-ink/6 transition-transform duration-500 ease-(--ease-expo) group-hover:-translate-y-1"
          style={{ transitionDelay: `${i * 50}ms` }}
        >
          <p className="text-sm text-ink-soft">{k}</p>
          <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.03em] text-ink">
            {v}
          </p>
          <p className="text-sm text-ink-soft">{unit}</p>
          <p className="mt-4 flex items-center gap-1.5 text-sm text-indigo">
            <SealCheckIcon weight="fill" className="size-4" /> In source
            <Cite n={i + 1} />
          </p>
        </div>
      ))}
      <div className="flex items-start gap-3 rounded-[16px] border border-dashed border-ink/25 p-5 text-ink-soft sm:col-span-3">
        <ProhibitIcon className="mt-0.5 size-5 shrink-0" />
        <p>
          No tile for "average rent nearby": a figure that isn't in a verified passage never becomes
          a visual.
        </p>
      </div>
    </div>
  );
}

const LANGS = [
  "English",
  "हिन्दी",
  "বাংলা",
  "తెలుగు",
  "मराठी",
  "தமிழ்",
  "ગુજરાતી",
  "ಕನ್ನಡ",
  "മലയാളം",
  "ਪੰਜਾਬੀ",
  "ଓଡ଼ିଆ",
];

function LanguageVisual() {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[16px] bg-sheet p-6 shadow-[var(--shadow-sheet)] ring-1 ring-ink/6">
        <p className="text-sm text-ink-soft">Answer in Telugu</p>
        <p lang="te" className="mt-2 text-lg leading-relaxed text-ink">
          ఐదవ పని దినం తర్వాత అద్దె చెల్లించకపోతే, చెల్లించని ప్రతి రోజుకు $75, నెలకు గరిష్టంగా $600.
          <Cite n={1} />
        </p>
        <p className="mt-4 rounded-[10px] bg-cream px-3 py-2.5 font-paper text-ink/85">
          <Cite n={1} /> "late fee of $75 for each day it remains unpaid"
        </p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {LANGS.map((l, i) => (
          <li
            key={l}
            className={cn(
              "rounded-full px-3 py-1.5 ring-1 transition-colors duration-200",
              i === 3
                ? "bg-indigo text-cream ring-indigo"
                : "bg-sheet text-ink ring-ink/10 hover:ring-indigo/40",
            )}
          >
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ResearchVisual() {
  return (
    <div className="rounded-[16px] bg-sheet p-6 shadow-[var(--shadow-sheet)] ring-1 ring-ink/6">
      <p className="text-lg leading-snug font-medium text-ink">
        {ANSWER}
        <Cite n={1} />
      </p>
      <p className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
        <SealCheckIcon weight="fill" className="size-4 text-indigo" /> Checked against
        harbor-lease-v2.pdf
      </p>
      <div className="mt-5 rounded-[14px] border border-dashed border-ink/25 bg-cream/60 p-5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <AnimatedIcon
            icon={GlobeHemisphereWestIcon}
            motion="spin"
            size={20}
            className="text-indigo"
          />
          <span className="font-semibold text-ink">Beyond your documents</span>
          <span className="text-sm text-ink-soft">
            From the web, not checked against your files
          </span>
        </p>
        <span aria-hidden className="mt-4 flex flex-col gap-2">
          {[94, 86, 60].map((w) => (
            <span key={w} className="ink-line" style={{ width: `${w}%` }} />
          ))}
        </span>
        <ol className="mt-4 flex flex-col gap-1 border-t border-ink/10 pt-3 text-sm text-ink-soft">
          <li>1. A tenant guide (web page)</li>
          <li>2. A housing law summary (web page)</li>
        </ol>
      </div>
    </div>
  );
}
