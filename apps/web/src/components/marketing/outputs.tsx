import {
  DownloadSimpleIcon,
  GlobeHemisphereWestIcon,
  ProhibitIcon,
  SealCheckIcon,
} from "@phosphor-icons/react/ssr";
import type { CSSProperties, ReactNode } from "react";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { Cite, Sheet } from "@/components/site/paper";
import { cn } from "@/lib/utils";
import { ANSWER, PAPER } from "./samples";

type Output = {
  id: string;
  label: string;
  title: string;
  body: string;
  visual: ReactNode;
  span: string;
};

const d = (n: number) => ({ "--d": n }) as CSSProperties;

const OUTPUTS: Output[] = [
  {
    id: "notes",
    label: "Notes",
    title: "Notes you can hand in.",
    body: "Short notes, a summary, a study guide or a visual summary, with the same citations. Download as PDF or Word.",
    visual: <NotesVisual />,
    span: "lg:col-span-7",
  },
  {
    id: "visual",
    label: "Visuals",
    title: "Charts only from checked figures.",
    body: "Stat tiles, bars and timelines, each shown only if its figure is in a verified passage.",
    visual: <ChartVisual />,
    span: "lg:col-span-5",
  },
  {
    id: "table",
    label: "Tables",
    title: "Comparisons come back as tables.",
    body: "With a Source column, so every row points to its passage.",
    visual: <TableVisual />,
    span: "lg:col-span-4",
  },
  {
    id: "language",
    label: "Languages",
    title: "Ask and read in 11 languages.",
    body: "Quotes stay in the document's own words, so they can still be checked.",
    visual: <LanguageVisual />,
    span: "lg:col-span-4",
  },
  {
    id: "research",
    label: "Research",
    title: "Research mode, kept apart.",
    body: "Web context in its own labelled section. Only your question is searched, never your files.",
    visual: <ResearchVisual />,
    span: "lg:col-span-4",
  },
];

/**
 * What you can take away, as a grid. Each card holds a small infographic that renders finished
 * and replays on hover: notes write in, bars grow and the figure counts up, table rows light up
 * in turn, languages cycle, the web section draws in under the checked answer.
 */
export function Outputs() {
  return (
    <section aria-labelledby="outputs-title" className="bg-cream-deep py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[760px]">
            <p className="font-mono text-sm tracking-[0.06em] text-indigo uppercase">Outputs</p>
            <h2
              id="outputs-title"
              className="mt-4 font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
            >
              More than an answer.
            </h2>
          </div>
          <p className="max-w-[40ch] text-lg leading-relaxed text-ink-soft md:text-right">
            The same rules follow everything it writes for you: it comes from your documents, and it
            says where.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-4 md:mt-16 md:grid-cols-2 lg:grid-cols-12">
          {OUTPUTS.map((o, i) => (
            <article
              key={o.id}
              aria-labelledby={`out-${o.id}`}
              className={cn(
                "play group flex flex-col rounded-[18px] bg-sheet p-6 text-ink ring-1 ring-ink/8 transition-shadow duration-500 ease-(--ease-expo) hover:shadow-[var(--shadow-sheet-lift)] md:p-7",
                o.span,
                i === 0 && "md:col-span-2",
              )}
            >
              <p className="font-mono text-sm text-indigo">{o.label}</p>
              <h3
                id={`out-${o.id}`}
                className="mt-3 font-display text-2xl leading-[1.12] font-semibold tracking-[-0.02em]"
              >
                {o.title}
              </h3>
              <p className="mt-2 max-w-[52ch] leading-relaxed text-ink-soft">{o.body}</p>
              <div
                aria-hidden
                className="mt-6 flex flex-1 flex-col justify-center rounded-[14px] bg-cream p-4 sm:p-5"
              >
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
  const notes = [
    ["410 students, ages 14 to 17, over 12 weeks.", 1],
    ["Later start: 34 more minutes of sleep a night.", 2],
    ["Bedtimes did not change.", 3],
  ] as const;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <Sheet
        className="p-5"
        header={
          <>
            <span>Sleep study notes</span>
            <span>Study guide</span>
          </>
        }
      >
        <p className="font-paper text-lg font-semibold">What the trial found</p>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 font-paper leading-relaxed text-ink/85 marker:text-indigo">
          {notes.map(([text, n], i) => (
            <li key={text} data-in style={d(i + 1)}>
              {text}
              <Cite n={n} />
            </li>
          ))}
        </ul>
      </Sheet>
      <div className="flex flex-row flex-wrap gap-2 sm:flex-col">
        {["PDF", "Word"].map((l, i) => (
          <span
            key={l}
            data-in
            style={d(i + 5)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-sheet px-4 ring-1 ring-ink/12"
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

function ChartVisual() {
  const bars = [
    { label: "Standard start", value: "7 h 08", h: 71 },
    { label: "Later start", value: "7 h 42", h: 92 },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-soft">Extra sleep a night</p>
          <p className="font-display text-4xl font-semibold tracking-[-0.03em]">
            +<span className="count" style={{ "--to": 34 } as CSSProperties} /> min
          </p>
        </div>
        <p className="flex items-center gap-1.5 text-sm text-indigo">
          <SealCheckIcon weight="fill" className="size-4" /> In source
          <Cite n={1} />
        </p>
      </div>
      <div className="grid h-[132px] grid-cols-2 items-end gap-4 border-b border-ink/15 px-2">
        {bars.map((b, i) => (
          <div key={b.label} className="flex h-full flex-col justify-end gap-1.5">
            <span className="text-center font-mono text-sm text-ink-soft">{b.value}</span>
            <span
              data-grow-y
              style={{ ...d(i), height: `${b.h}%` }}
              className={cn("rounded-t-[6px]", i ? "bg-indigo" : "bg-indigo/30")}
            />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 px-2 text-center text-sm text-ink-soft">
        {bars.map((b) => (
          <span key={b.label}>{b.label}</span>
        ))}
      </div>
      <p className="flex items-start gap-2 rounded-[10px] border border-dashed border-ink/25 px-3 py-2.5 text-sm text-ink-soft">
        <ProhibitIcon className="mt-0.5 size-4 shrink-0" />
        No bar for "teens nationwide": that figure isn't in a verified passage.
      </p>
    </div>
  );
}

const ROWS = [
  ["Mean sleep", "7 h 08", "7 h 42", 1],
  ["Students", "212", "198", 2],
  ["Late arrivals", "1.3", "0.6", 3],
] as const;

function TableVisual() {
  return (
    <div className="overflow-hidden rounded-[10px] bg-sheet ring-1 ring-ink/8">
      <table className="w-full text-left text-sm">
        <thead className="font-mono text-ink-soft">
          <tr className="border-b border-ink/10">
            <th className="px-3 py-2.5 font-normal">Measure</th>
            <th className="px-2 py-2.5 font-normal">8:00</th>
            <th className="px-2 py-2.5 font-normal">8:50</th>
            <th className="px-3 py-2.5 text-right font-normal">Source</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([item, a, b, n], i) => (
            <tr key={item} data-glow style={d(i)} className="border-b border-ink/8 last:border-0">
              <td className="px-3 py-2.5 font-medium">{item}</td>
              <td className="px-2 py-2.5 text-ink/80">{a}</td>
              <td className="px-2 py-2.5 text-ink/80">{b}</td>
              <td className="px-3 py-2.5 text-right">
                <Cite n={n} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const LANGS = ["English", "हिन्दी", "বাংলা", "తెలుగు", "தமிழ்", "मराठी", "ગુજરાતી", "ಕನ್ನಡ"];

function LanguageVisual() {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-[12px] bg-sheet p-4 ring-1 ring-ink/8">
        <p className="text-sm text-ink-soft">Answer in Telugu</p>
        <p lang="te" className="mt-1.5 leading-relaxed">
          విద్యార్థులు ప్రతి రాత్రి సగటున 34 నిమిషాలు ఎక్కువగా నిద్రపోయారు.
          <Cite n={1} />
        </p>
        <p className="mt-3 rounded-[8px] bg-cream px-2.5 py-2 font-paper text-ink/85">
          <Cite n={1} /> "{PAPER.quote}"
        </p>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {LANGS.map((l, i) => (
          <li
            key={l}
            data-chip
            style={d(i)}
            className={cn(
              "rounded-full px-3 py-1 ring-1",
              i === 3 ? "bg-indigo text-cream ring-indigo" : "bg-sheet ring-ink/10",
            )}
          >
            {l}
          </li>
        ))}
        <li className="px-1 py-1 text-ink-soft">+3</li>
      </ul>
    </div>
  );
}

function ResearchVisual() {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-[12px] bg-sheet p-4 ring-1 ring-ink/8">
        <p className="leading-snug font-medium">
          {ANSWER}
          <Cite n={1} />
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft">
          <SealCheckIcon weight="fill" className="size-4 text-indigo" /> Checked against your files
        </p>
      </div>
      <div data-in style={d(2)} className="rounded-[12px] border border-dashed border-ink/25 p-4">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <AnimatedIcon
            icon={GlobeHemisphereWestIcon}
            motion="spin"
            size={20}
            className="text-indigo"
          />
          <span className="font-semibold">Beyond your documents</span>
        </p>
        <p className="mt-1 text-sm text-ink-soft">From the web, not checked against your files</p>
        <ol className="mt-3 flex flex-col gap-1 border-t border-ink/10 pt-2 text-sm text-ink-soft">
          <li data-in style={d(4)}>
            1. A school health guide (web page)
          </li>
          <li data-in style={d(5)}>
            2. A sleep research summary (web page)
          </li>
        </ol>
      </div>
    </div>
  );
}
