import {
  FileDocIcon,
  FilePdfIcon,
  FileTextIcon,
  ImageIcon,
  LinkSimpleIcon,
  MarkdownLogoIcon,
  ScissorsIcon,
} from "@phosphor-icons/react/ssr";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { FileTag, InkLines, Marker, Sheet, Stamp } from "@/components/site/paper";
import { cn } from "@/lib/utils";
import { PAPER } from "./samples";

/*
 * Paper props for the "what happens to a file" cards. Each renders its finished state; on large
 * screens GSAP plays them from an earlier state as their card arrives (data-* hooks below).
 */

const FILES = [
  { icon: FilePdfIcon, tag: "PDF", turn: -10 },
  { icon: FileDocIcon, tag: "Word", turn: -4 },
  { icon: MarkdownLogoIcon, tag: "Markdown", turn: 2 },
  { icon: FileTextIcon, tag: "Text", turn: 8 },
  { icon: ImageIcon, tag: "Photo", turn: 14 },
] as const;

export function UploadVisual() {
  return (
    <div
      data-fan-root
      className="group relative mx-auto h-[300px] w-full max-w-[600px] [--gap:34px] sm:h-[400px] sm:[--gap:70px]"
      style={{ "--fan": 1 } as React.CSSProperties}
    >
      {FILES.map(({ icon, tag, turn }, i) => (
        <div
          key={tag}
          className="absolute bottom-6 left-1/2 w-[124px] origin-[50%_120%] sm:w-[210px]"
          style={{
            transform: `translateX(-50%) rotate(calc(var(--fan) * ${turn}deg)) translateX(calc(var(--fan) * ${i - 2} * var(--gap)))`,
          }}
        >
          <Sheet
            className="aspect-[1/1.32] p-4 transition-transform duration-500 ease-(--ease-expo) group-hover:-translate-y-3"
            style={{ transitionDelay: `${i * 40}ms` }}
          >
            <span className="flex items-center gap-2 text-indigo">
              <AnimatedIcon icon={icon} motion="tilt" size={26} />
            </span>
            <InkLines className="mt-4" widths={[90, 74, 86, 60, 80]} lineClassName="h-1.5" />
            <span className="mt-auto block pt-5">
              <FileTag>{tag}</FileTag>
            </span>
          </Sheet>
        </div>
      ))}
      <div
        data-link-chip
        className="absolute top-2 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-sheet py-2 pr-4 pl-3 text-ink shadow-[var(--shadow-sheet)]"
      >
        <AnimatedIcon icon={LinkSimpleIcon} motion="spin" size={18} className="text-indigo" />
        <span className="font-mono text-sm whitespace-nowrap">school-start-policy (web page)</span>
      </div>
    </div>
  );
}

const OUTCOMES = [
  ["Sleep a night", "7 h 08 min", "7 h 42 min"],
  ["Sleepiness score", "9.1", "7.4"],
  ["Late arrivals a week", "1.3", "0.6"],
  ["Attendance", "94%", "96%"],
];

function OutcomeTable({ rows, repeated = false }: { rows: string[][]; repeated?: boolean }) {
  return (
    <table className="w-full font-paper text-[15px]">
      <thead>
        <tr className={cn("border-b border-ink/15 text-left", repeated && "bg-indigo-soft")}>
          <th className="py-1.5 pr-2 font-semibold">Outcome</th>
          <th className="py-1.5 pr-2 font-semibold">Standard</th>
          <th className="py-1.5 font-semibold">Later start</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-b border-ink/8 text-ink/80 last:border-0">
            {r.map((c) => (
              <td key={c} className="py-1.5 pr-2 align-top">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TableVisual() {
  return (
    <div className="relative mx-auto flex w-full max-w-[560px] flex-col gap-4">
      <div data-chunk="a">
        <Sheet className="p-5" header={<span>Sleep study › Table 2</span>}>
          <OutcomeTable rows={OUTCOMES.slice(0, 2)} />
        </Sheet>
      </div>
      <div className="relative flex items-center gap-3 text-cream/85" data-cut>
        <span className="h-px flex-1 border-t-2 border-dashed border-cream/50" />
        <span className="flex items-center gap-2 font-mono text-sm">
          <AnimatedIcon icon={ScissorsIcon} motion="wiggle" size={18} /> split between rows
        </span>
        <span className="h-px flex-1 border-t-2 border-dashed border-cream/50" />
      </div>
      <div data-chunk="b">
        <Sheet className="p-5" header={<span>Sleep study › Table 2 (header repeated)</span>}>
          <OutcomeTable rows={OUTCOMES.slice(2)} repeated />
        </Sheet>
      </div>
    </div>
  );
}

export function BriefVisual() {
  const facts = [
    ["Design", "Randomised trial, 12 weeks", "p. 2"],
    ["Students", "410, ages 14 to 17", "p. 3"],
    ["Main finding", "34 more minutes of sleep a night", `p. ${PAPER.page}`],
    ["Limitation", "Two schools in one city", "p. 11"],
  ];
  return (
    <div className="mx-auto w-full max-w-[540px]">
      <Sheet
        className="p-6 md:p-7"
        header={
          <>
            <span>Document brief</span>
            <span>Research paper</span>
          </>
        }
      >
        <p className="font-paper text-[17px] leading-snug">
          A 12-week trial of a later school start at two high schools, with sleep measured by
          diaries and wrist trackers.
        </p>
        <dl className="mt-4">
          {facts.map(([k, v, p]) => (
            <div
              key={k}
              data-fact
              className="flex items-baseline gap-3 border-b border-ink/8 py-1.5 last:border-0"
            >
              <dt className="w-28 shrink-0 text-ink-soft">{k}</dt>
              <dd className="flex-1 font-medium">{v}</dd>
              <dd className="font-mono text-sm text-indigo">{p}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-ink-soft">Questions it can answer</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {["Did bedtimes change?", "Who funded the study?"].map((q) => (
            <span key={q} data-fact className="rounded-full bg-indigo-soft px-3 py-1 text-indigo">
              {q}
            </span>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

export function VersionVisual() {
  return (
    <div className="relative mx-auto h-[400px] w-full max-w-[560px]">
      <div data-v1 className="absolute top-0 left-0 w-[72%]">
        <Sheet
          className="aspect-[1/1.12] p-5"
          header={
            <>
              <span>sleep-study-v1.pdf</span>
              <span>v1</span>
            </>
          }
        >
          <Stamp tone="ink" className="mb-3 -rotate-6 self-start">
            Replaced
          </Stamp>
          <p className="font-paper font-semibold">{PAPER.section}</p>
          <p className="mt-1.5 font-paper text-[15px] leading-relaxed text-ink/70">
            ...slept a mean of <span className="line-through decoration-2">31</span> minutes longer
            per night (95% CI <span className="line-through decoration-2">22 to 40</span>)...
          </p>
        </Sheet>
      </div>
      <div data-v2 className="absolute right-0 bottom-0 w-[72%]">
        <Sheet
          className="aspect-[1/1.12] p-5"
          header={
            <>
              <span>{PAPER.file}</span>
              <span>v2</span>
            </>
          }
        >
          <p className="font-paper font-semibold">{PAPER.section}</p>
          <p className="mt-1.5 font-paper text-[15px] leading-relaxed">
            ...<Marker>{PAPER.quote}</Marker> (95% CI 27 to 41)...
          </p>
          <Stamp className="mt-5 -rotate-3">Current version</Stamp>
        </Sheet>
      </div>
    </div>
  );
}
