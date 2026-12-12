"use client";

import {
  CheckIcon,
  FilePdfIcon,
  FileTextIcon,
  FolderSimpleIcon,
  HardDrivesIcon,
  LinkSimpleIcon,
  LockSimpleIcon,
  ScanIcon,
} from "@phosphor-icons/react/ssr";
import type { CSSProperties, ReactNode } from "react";
import { useRef } from "react";
import { AnimatedIcon, type IconMotion } from "@/components/site/animated-icon";
import { InkLines, Sheet } from "@/components/site/paper";
import { cardStack } from "@/lib/card-stack";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { LIBRARY, PAPER } from "./samples";

type Folder = {
  tab: string;
  icon: Parameters<typeof AnimatedIcon>[0]["icon"];
  motion: IconMotion;
  title: string;
  body: string;
  visual: ReactNode;
};

const FOLDERS: Folder[] = [
  {
    tab: "Access",
    icon: LockSimpleIcon,
    motion: "shackle",
    title: "Two locks on every query.",
    body: "Every database query filters by your account, and Postgres Row Level Security checks it again under a role that can't skip the check. A test tries to read another person's files on every run.",
    visual: <LocksVisual />,
  },
  {
    tab: "Storage",
    icon: HardDrivesIcon,
    motion: "pop",
    title: "5 GB of your own.",
    body: "Each account gets 5 GB of private cloud storage, every version counted. Originals sit in a private bucket and open only through links that stop working after 5 minutes.",
    visual: <StorageVisual />,
  },
  {
    tab: "Spaces",
    icon: FolderSimpleIcon,
    motion: "tilt",
    title: "A space for every project.",
    body: "Group papers, notes and web pages under one name with your own instructions. Chats in a space search only its files, and its suggested questions come from them.",
    visual: <SpaceVisual />,
  },
  {
    tab: "OCR",
    icon: ScanIcon,
    motion: "scan",
    title: "Scans and photos get read.",
    body: "Pages without a text layer and photos of pages are read with OCR, tables included, up to 40 pages a file. They keep their page numbers, so citations still point to the right page.",
    visual: <ScanVisual />,
  },
];

/** Where the section title sticks while the folders stack (just under the floating header). */
const HEAD_TOP = 104;

/**
 * Your files, as a stack of folders. On large screens the title stays in view while each folder
 * slides up and settles over the last at the same height, mid-screen, so their tabs fill in one
 * row. Short windows, phones and reduced motion get a plain column of folders.
 */
export function Privacy() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        const el = root.current;
        const list = el?.querySelector<HTMLElement>("[data-stack]");
        const head = el?.querySelector<HTMLElement>("[data-stack-head]");
        if (!el || !list || !head) return;
        const cards = Array.from(list.querySelectorAll<HTMLElement>(":scope > [data-card]"));
        const tallest = () => Math.max(...cards.map((c) => c.offsetHeight));
        // Centred in the window, but never up under the title.
        const pinTop = () =>
          Math.round(
            Math.max(HEAD_TOP + head.offsetHeight + 28, (window.innerHeight - tallest()) / 2 + 24),
          );
        // While the folders stack, the title is held in place too, and lets go at the moment the
        // last folder does, so the two leave together.
        let headPin: ScrollTrigger | null = null;
        const stop = cardStack(list, {
          top: pinTop,
          step: 0,
          scale: 0.96,
          dim: 0.5,
          onChange: (stacked) => {
            headPin?.kill();
            headPin = null;
            if (!stacked) return;
            headPin = ScrollTrigger.create({
              trigger: head,
              pin: true,
              pinSpacing: false,
              start: `top ${HEAD_TOP}px`,
              endTrigger: list,
              // The last folder lets go when the list's bottom edge (after its short ::after hold)
              // reaches the folder's bottom.
              end: () => `bottom ${pinTop() + (cards[cards.length - 1]?.offsetHeight ?? 0)}px`,
              invalidateOnRefresh: true,
            });
          },
        });

        // OCR: one pass of the scan line as its folder arrives; each region is boxed as it's read.
        const scan = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: '[data-folder="OCR"]', start: "top 75%", once: true },
        });
        scan
          .set("[data-scanline]", { opacity: 1 })
          .fromTo(
            "[data-scanline]",
            { y: 0 },
            {
              y: () => (el.querySelector("[data-scan-sheet]")?.clientHeight ?? 300) - 4,
              duration: 1.4,
            },
          )
          .from(
            "[data-box]",
            { clipPath: "inset(0 100% 0 0)", opacity: 0, stagger: 0.36, duration: 0.3 },
            0.1,
          )
          .to("[data-scanline]", { opacity: 0, duration: 0.15 });

        return stop;
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="privacy"
      aria-labelledby="privacy-title"
      className="relative scroll-mt-24 bg-cream py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div data-stack-head className="max-w-[760px]">
          <p className="font-mono text-sm tracking-[0.06em] text-indigo uppercase">Your library</p>
          <h2
            id="privacy-title"
            className="mt-4 font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
          >
            Your files stay yours.
          </h2>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-ink-soft">
            Private by default, organised by project, and readable even when they're scans.
          </p>
        </div>

        <ol
          data-stack
          className="relative z-10 mt-14 flex flex-col gap-8 data-stacking:gap-[20vh] data-stacking:after:block data-stacking:after:h-[4vh] data-stacking:after:content-['']"
        >
          {FOLDERS.map((f, i) => (
            <li
              key={f.tab}
              data-card
              data-folder={f.tab}
              className="group"
              style={{ "--n": i } as CSSProperties}
            >
              <span className="relative z-10 ml-6 inline-flex h-10 items-center gap-2 rounded-t-[12px] bg-sheet px-4 font-medium text-ink lg:ml-[calc(1.5rem+var(--n)*10rem)]">
                <AnimatedIcon icon={f.icon} motion={f.motion} size={18} className="text-indigo" />
                {f.tab}
              </span>
              <article
                data-card-face
                className="relative origin-top rounded-[18px] bg-sheet p-7 shadow-[var(--shadow-sheet)] ring-1 ring-ink/6 transition-shadow duration-500 group-hover:shadow-[var(--shadow-sheet-lift)] md:p-10 stage:min-h-[400px]"
              >
                <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
                  <div>
                    <p className="font-mono text-sm text-ink-soft tabular-nums">0{i + 1} / 04</p>
                    <h3 className="mt-3 font-display text-[clamp(1.9rem,3vw,2.75rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-ink">
                      {f.title}
                    </h3>
                    <p className="mt-4 max-w-[44ch] leading-relaxed text-ink-soft">{f.body}</p>
                  </div>
                  <div aria-hidden>{f.visual}</div>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function LocksVisual() {
  const rows = [
    ["Query filter", "user = you"],
    ["Row Level Security", "role can't bypass"],
  ];
  return (
    <div className="flex flex-col gap-3">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center gap-4 rounded-[14px] bg-cream px-5 py-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-indigo text-cream">
            <AnimatedIcon icon={LockSimpleIcon} motion="shackle" size={22} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-ink">{k}</span>
            <span className="block font-mono text-sm text-ink-soft">{v}</span>
          </span>
          <CheckIcon weight="bold" className="size-5 text-indigo" />
        </div>
      ))}
      <p className="px-1 text-sm text-ink-soft">Other accounts: 0 rows visible</p>
    </div>
  );
}

function StorageVisual() {
  const parts = [
    { label: "Current versions", size: "1.2 GB", w: 24, cls: "bg-indigo" },
    { label: "Older versions", size: "0.3 GB", w: 6, cls: "bg-violet" },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-[14px] bg-cream p-5">
        <p className="flex items-baseline justify-between">
          <span className="font-medium text-ink">Storage</span>
          <span className="font-mono text-sm text-ink-soft">1.5 GB of 5 GB</span>
        </p>
        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-ink/8">
          {parts.map((p) => (
            <span
              key={p.label}
              className={cn(
                p.cls,
                "origin-left transition-transform duration-700 ease-(--ease-expo) group-hover:scale-x-110",
              )}
              style={{ width: `${p.w}%` }}
            />
          ))}
        </div>
        <ul className="mt-4 flex flex-col gap-2 text-sm">
          {parts.map((p) => (
            <li key={p.label} className="flex items-center gap-2 text-ink-soft">
              <span className={`size-2.5 rounded-full ${p.cls}`} />
              <span className="flex-1">{p.label}</span>
              <span className="font-mono">{p.size}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center gap-3 rounded-[14px] bg-cream px-5 py-3.5">
        <AnimatedIcon icon={LinkSimpleIcon} motion="spin" size={20} className="text-indigo" />
        <span className="min-w-0 flex-1 truncate font-mono text-sm text-ink-soft">
          {PAPER.file} · signed link
        </span>
        <span className="font-mono text-sm text-indigo tabular-nums">4:06</span>
      </div>
    </div>
  );
}

function SpaceVisual() {
  const items = [
    { icon: FilePdfIcon, name: PAPER.file },
    { icon: LinkSimpleIcon, name: "school-start-policy (web page)" },
    { icon: FileTextIcon, name: LIBRARY.notes },
  ];
  return (
    <div className="pt-8">
      <div className="relative rounded-[6px] bg-cream-deep p-5 pt-6">
        <span className="absolute -top-8 left-0 flex h-9 items-center gap-2 rounded-t-[8px] bg-cream-deep px-4 font-medium text-ink">
          <FolderSimpleIcon size={18} className="text-indigo" />
          Thesis research
        </span>
        <ul className="flex flex-col gap-2">
          {items.map(({ icon: Glyph, name }, i) => (
            <li
              key={name}
              className="flex items-center gap-3 rounded-[10px] bg-sheet px-3 py-2.5 text-ink shadow-[0_1px_2px_rgb(20_17_42/0.06)] transition-transform duration-500 ease-(--ease-expo) group-hover:translate-x-1.5"
              style={{ transitionDelay: `${i * 50}ms` }}
            >
              <Glyph size={20} className="shrink-0 text-indigo" />
              <span className="truncate">{name}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-[10px] border border-ink/12 bg-cream p-3">
          <p className="text-sm text-ink-soft">Instructions for this space</p>
          <p className="mt-1 text-ink">"I'm writing a literature review; note sample sizes."</p>
        </div>
      </div>
    </div>
  );
}

const SCAN_BOXES = [
  { label: "Heading", top: "10%", height: "9%", left: "8%", width: "56%" },
  { label: "Paragraph", top: "25%", height: "21%", left: "8%", width: "84%" },
  { label: "Table", top: "54%", height: "34%", left: "8%", width: "84%" },
];

function ScanVisual() {
  return (
    <div className="mx-auto w-full max-w-[300px]">
      <div className="relative -rotate-2" data-scan-sheet>
        <Sheet className="aspect-[1/1.12] p-0" style={{ backgroundColor: "#f2ebdc" }}>
          <div className="absolute inset-0 p-[8%]">
            <span aria-hidden className="block h-[6%] w-1/2 rounded-full bg-ink/25" />
            <InkLines className="mt-[10%]" widths={[96, 88, 92, 70]} lineClassName="bg-ink/18" />
            <div aria-hidden className="mt-[12%] grid grid-cols-3 gap-x-3 gap-y-3">
              {Array.from({ length: 12 }, (_, n) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: static table cells
                  key={n}
                  className={cn("h-2 rounded-full", n < 3 ? "bg-ink/30" : "bg-ink/15")}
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
            style={{ opacity: 0 }}
          />
        </Sheet>
      </div>
      <p className="mt-4 text-center font-mono text-sm text-ink-soft">
        {LIBRARY.scan} · 1 table found
      </p>
    </div>
  );
}
