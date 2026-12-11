import {
  FileDocIcon,
  FilePdfIcon,
  FileTextIcon,
  FolderSimpleIcon,
  ImageIcon,
  LinkSimpleIcon,
  MarkdownLogoIcon,
  ScissorsIcon,
} from "@phosphor-icons/react/ssr";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { FileTag, InkLines, Marker, Sheet, Stamp } from "@/components/site/paper";
import { cn } from "@/lib/utils";

/*
 * Paper props for the "what happens to a file" track. Each renders its finished state; the track
 * scrubs them from an earlier state with GSAP on large screens (data-* hooks below).
 */

const FILES = [
  { icon: FilePdfIcon, name: "harbor-lease-v2.pdf", tag: "PDF", turn: -10 },
  { icon: FileDocIcon, name: "supplier-terms.docx", tag: "Word", turn: -4 },
  { icon: MarkdownLogoIcon, name: "handbook.md", tag: "Markdown", turn: 2 },
  { icon: FileTextIcon, name: "meeting-notes.txt", tag: "Text", turn: 8 },
  { icon: ImageIcon, name: "receipt-photo.jpg", tag: "Photo", turn: 14 },
] as const;

export function UploadVisual() {
  return (
    <div
      data-fan-root
      className="group relative mx-auto h-[330px] w-full max-w-[640px] [--gap:34px] sm:h-[460px] sm:[--gap:74px]"
      style={{ "--fan": 1 } as React.CSSProperties}
    >
      {FILES.map(({ icon, name, tag, turn }, i) => (
        <div
          key={name}
          data-fan
          className="absolute bottom-10 left-1/2 w-[132px] origin-[50%_120%] sm:w-[236px]"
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
        <span className="font-mono text-sm whitespace-nowrap">tenancy-guide (web page)</span>
      </div>
    </div>
  );
}

const SCAN_BOXES = [
  { label: "Heading", top: "9%", height: "8%", left: "8%", width: "58%" },
  { label: "Paragraph", top: "22%", height: "22%", left: "8%", width: "84%" },
  { label: "Table", top: "50%", height: "34%", left: "8%", width: "84%" },
];

export function ScanVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[min(460px,50svh)]">
      <div className="relative -rotate-2" data-scan-sheet>
        <Sheet className="aspect-[1/1.3] p-0" style={{ backgroundColor: "#f2ebdc" }}>
          <div className="absolute inset-0 p-[8%]">
            <span aria-hidden className="block h-[5%] w-1/2 rounded-full bg-ink/25" />
            <InkLines className="mt-[9%]" widths={[96, 88, 92, 70]} lineClassName="bg-ink/18" />
            <div aria-hidden className="mt-[12%] grid grid-cols-3 gap-x-3 gap-y-3">
              {Array.from({ length: 12 }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: static table cells
                  key={i}
                  className={cn("h-2 rounded-full", i < 3 ? "bg-ink/30" : "bg-ink/15")}
                />
              ))}
            </div>
          </div>
          {SCAN_BOXES.map((b) => (
            <span
              key={b.label}
              data-box
              className="absolute rounded-[3px] border-[1.5px] border-dashed border-indigo bg-indigo/5"
              style={{ top: b.top, height: b.height, left: b.left, width: b.width }}
            >
              <span className="absolute -top-px left-[-1.5px] -translate-y-full rounded-t-[4px] bg-indigo px-1.5 font-mono text-sm leading-6 text-cream">
                {b.label}
              </span>
            </span>
          ))}
          <span
            aria-hidden
            data-scanline
            className="absolute inset-x-0 top-0 h-[2px] bg-indigo shadow-[0_0_0_1px_rgb(50_1_198/0.15),0_-18px_24px_rgb(50_1_198/0.12)]"
            style={{ transform: "translateY(-10px)", opacity: 0 }}
          />
        </Sheet>
      </div>
      <p className="mt-5 text-center font-mono text-sm text-cream/80">
        Read with OCR, page 1 of 1, 1 table found
      </p>
    </div>
  );
}

const LEAVE = [
  ["Annual leave", "25", "Yes, 2 weeks ahead"],
  ["Sick leave", "Unlimited, reasonable", "No"],
  ["Parental leave", "26 weeks paid", "Yes, 8 weeks ahead"],
  ["Volunteering", "2", "Yes"],
];

function LeaveTable({ rows, repeated = false }: { rows: string[][]; repeated?: boolean }) {
  return (
    <table className="w-full font-paper text-[15px]">
      <thead>
        <tr className={cn("border-b border-ink/15 text-left", repeated && "bg-indigo-soft")}>
          <th className="py-1.5 pr-2 font-semibold">Leave type</th>
          <th className="py-1.5 pr-2 font-semibold">Days per year</th>
          <th className="py-1.5 font-semibold">Needs approval</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-b border-ink/8 last:border-0 text-ink/80">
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
    <div className="relative mx-auto flex w-full max-w-[600px] flex-col gap-4">
      <div data-chunk="a">
        <Sheet className="p-5" header={<span>Handbook › Leave</span>}>
          <LeaveTable rows={LEAVE.slice(0, 2)} />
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
        <Sheet className="p-5" header={<span>Handbook › Leave (header repeated)</span>}>
          <LeaveTable rows={LEAVE.slice(2)} repeated />
        </Sheet>
      </div>
    </div>
  );
}

export function BriefVisual() {
  const facts = [
    ["Rent", "$2,400 a month", "p. 1"],
    ["Term", "1 Mar 2026 to 28 Feb 2027", "p. 1"],
    ["Deposit", "$3,600", "p. 1"],
    ["Notice to leave", "60 days", "p. 2"],
  ];
  return (
    <div className="mx-auto w-full max-w-[560px]">
      <Sheet
        className="p-7"
        header={
          <>
            <span>Document brief</span>
            <span>Residential lease</span>
          </>
        }
      >
        <p className="font-paper text-[17px] leading-snug">
          A 12-month lease for 41 Quay Street, Unit 7B, between Harbor Point Properties LLC and
          Jordan Ellis.
        </p>
        <dl className="mt-4">
          {facts.map(([k, v, p]) => (
            <div
              key={k}
              data-fact
              className="flex items-baseline gap-3 border-b border-ink/8 py-1.5 last:border-0"
            >
              <dt className="w-32 shrink-0 text-ink-soft">{k}</dt>
              <dd className="flex-1 font-medium">{v}</dd>
              <dd className="font-mono text-sm text-indigo">{p}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-ink-soft">Questions it can answer</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {["Can I keep a cat?", "Who pays for internet?"].map((q) => (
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
    <div className="relative mx-auto h-[480px] w-full max-w-[580px]">
      <div data-v1 className="absolute top-0 left-0 w-[72%]">
        <Sheet
          className="aspect-[1/1.2] p-5"
          header={
            <>
              <span>harbor-lease-v1.pdf</span>
              <span>v1</span>
            </>
          }
        >
          <Stamp tone="ink" className="mb-3 -rotate-6 self-start">
            Replaced
          </Stamp>
          <p className="font-paper font-semibold">4. Late Payment</p>
          <p className="mt-1.5 font-paper text-[15px] leading-relaxed text-ink/70">
            ...a late fee of <span className="line-through decoration-2">$50</span> for each day it
            remains unpaid, up to <span className="line-through decoration-2">$500</span>...
          </p>
        </Sheet>
      </div>
      <div data-v2 className="absolute right-0 bottom-0 w-[72%]">
        <Sheet
          className="aspect-[1/1.2] p-5"
          header={
            <>
              <span>harbor-lease-v2.pdf</span>
              <span>v2</span>
            </>
          }
        >
          <p className="font-paper font-semibold">4. Late Payment</p>
          <p className="mt-1.5 font-paper text-[15px] leading-relaxed">
            ...a <Marker>late fee of $75 for each day</Marker> it remains unpaid, up to $600...
          </p>
          <Stamp className="mt-5 -rotate-3">Current version</Stamp>
        </Sheet>
      </div>
    </div>
  );
}

export function SpaceVisual() {
  const items = [
    { icon: FilePdfIcon, name: "harbor-lease-v2.pdf" },
    { icon: LinkSimpleIcon, name: "deposit-rules (web page)" },
    { icon: FileTextIcon, name: "move-in-checklist.txt" },
  ];
  return (
    <div className="mx-auto w-full max-w-[540px]">
      <div className="relative rounded-[6px] bg-cream-deep p-5 pt-7 shadow-[var(--shadow-sheet)]">
        <span className="absolute -top-8 left-0 flex h-9 items-center gap-2 rounded-t-[8px] bg-cream-deep px-4 font-medium text-ink">
          <AnimatedIcon icon={FolderSimpleIcon} motion="tilt" size={18} className="text-indigo" />
          Tenancy 2026
        </span>
        <ul className="flex flex-col gap-2">
          {items.map(({ icon: Glyph, name }) => (
            <li
              key={name}
              data-space-item
              className="flex items-center gap-3 rounded-[10px] bg-sheet px-3 py-2.5 text-ink shadow-[0_1px_2px_rgb(20_17_42/0.06)]"
            >
              <Glyph size={20} className="shrink-0 text-indigo" />
              <span className="truncate">{name}</span>
            </li>
          ))}
        </ul>
        <div data-space-item className="mt-4 rounded-[10px] border border-ink/12 bg-cream p-3">
          <p className="text-sm text-ink-soft">Instructions for this space</p>
          <p className="mt-1 text-ink">"I'm a tenant; focus on money and deadlines."</p>
        </div>
      </div>
    </div>
  );
}
