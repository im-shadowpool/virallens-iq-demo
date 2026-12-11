"use client";

import {
  CheckIcon,
  HardDrivesIcon,
  LinkSimpleIcon,
  LockSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react/ssr";
import type { CSSProperties, ReactNode } from "react";
import { useRef } from "react";
import { AnimatedIcon, type IconMotion } from "@/components/site/animated-icon";
import { gsap, MQ, useGSAP } from "@/lib/motion";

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
    icon: LinkSimpleIcon,
    motion: "spin",
    title: "Private files, short links.",
    body: "Originals sit in a private bucket. Opening one makes a signed link that works for 5 minutes, then stops.",
    visual: <LinkVisual />,
  },
  {
    tab: "Space",
    icon: HardDrivesIcon,
    motion: "pop",
    title: "5 GB of your own.",
    body: "Each account gets 5 GB of private cloud storage. Every version counts, and the limit holds even when uploads run side by side. Settings shows what uses the space.",
    visual: <MeterVisual />,
  },
  {
    tab: "Delete",
    icon: TrashIcon,
    motion: "lid",
    title: "Delete means gone.",
    body: "Deleting a document erases its stored files, every version, every passage and vector, the quotes in your chats, and the text of any answer that quoted it.",
    visual: <DeleteVisual />,
  },
];

/**
 * Privacy as a stack of folders: each one slides up and settles over the last while the ones
 * beneath sink back. Large screens only; elsewhere they are simply a column of folders.
 */
export function Privacy() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        const cards = gsap.utils.toArray<HTMLElement>("[data-folder]");
        cards.forEach((card, i) => {
          const next = cards[i + 1];
          if (!next) return;
          // The folder underneath sinks back and its page goes blank, so only its tab and edge
          // show above the next one: no text peeking out behind text.
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: next, start: "top 85%", end: "top 30%", scrub: true },
          });
          tl.to(card.querySelector("[data-folder-body]"), { scale: 0.96 }, 0).to(
            card.querySelector("[data-folder-content]"),
            { opacity: 0 },
            0.35,
          );
        });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="privacy"
      aria-labelledby="privacy-title"
      className="relative scroll-mt-24 bg-cream-deep py-28 md:py-36"
    >
      <div className="mx-auto max-w-[1180px] px-5 md:px-10">
        <div className="max-w-[720px]">
          <h2
            id="privacy-title"
            className="font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
          >
            Your files stay yours.
          </h2>
          <p className="mt-6 max-w-[50ch] text-lg leading-relaxed text-ink-soft">
            Contracts, payslips and medical letters need more than a promise. Here is what keeps
            them private, and what happens when you want them gone.
          </p>
        </div>

        <ol className="mt-16 flex flex-col gap-8 stage:gap-[18vh]">
          {FOLDERS.map((f, i) => (
            <li
              key={f.tab}
              data-folder
              className="group stage:sticky"
              style={{ top: `calc(110px + ${i * 22}px)`, "--n": i } as CSSProperties}
            >
              <div data-folder-body className="origin-top">
                <span className="relative z-10 ml-6 inline-flex h-10 items-center gap-2 rounded-t-[12px] bg-sheet px-4 font-medium text-ink stage:ml-[calc(1.5rem+var(--n)*9.5rem)]">
                  <AnimatedIcon icon={f.icon} motion={f.motion} size={18} className="text-indigo" />
                  {f.tab}
                </span>
                <article className="rounded-[18px] bg-sheet p-7 shadow-[var(--shadow-sheet)] ring-1 ring-ink/6 transition-shadow duration-500 group-hover:shadow-[var(--shadow-sheet-lift)] md:p-10 stage:min-h-[400px]">
                  <div
                    data-folder-content
                    className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center"
                  >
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
              </div>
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

function LinkVisual() {
  return (
    <div className="rounded-[14px] bg-cream p-5">
      <div className="flex items-center gap-4">
        <svg aria-hidden="true" viewBox="0 0 48 48" className="size-14 shrink-0 -rotate-90">
          <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" className="stroke-ink/10" />
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset="18"
            className="stroke-indigo"
          />
        </svg>
        <div className="min-w-0">
          <p className="font-medium text-ink">harbor-lease-v2.pdf</p>
          <p className="font-mono text-sm text-ink-soft">signed link · expires in 4:06</p>
        </div>
      </div>
      <p className="mt-4 truncate rounded-[10px] bg-sheet px-3 py-2 font-mono text-sm text-ink-soft ring-1 ring-ink/8">
        …/harbor-lease-v2.pdf?X-Amz-Expires=300&amp;X-Amz-Signature=•••
      </p>
    </div>
  );
}

function MeterVisual() {
  const parts = [
    { label: "Current versions", size: "1.2 GB", w: 24, cls: "bg-indigo" },
    { label: "Older versions", size: "0.3 GB", w: 6, cls: "bg-violet" },
  ];
  return (
    <div className="rounded-[14px] bg-cream p-5">
      <p className="flex items-baseline justify-between">
        <span className="font-medium text-ink">Storage</span>
        <span className="font-mono text-sm text-ink-soft">1.5 GB of 5 GB</span>
      </p>
      <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-ink/8">
        {parts.map((p) => (
          <span key={p.label} className={p.cls} style={{ width: `${p.w}%` }} />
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
  );
}

function DeleteVisual() {
  return (
    <div className="rounded-[14px] bg-cream p-5">
      <p className="text-ink-soft">What is the late fee if rent is paid late?</p>
      <div className="mt-3 flex flex-col gap-2" aria-hidden>
        {[92, 78, 56].map((w) => (
          <span key={w} className="h-3.5 rounded-[3px] bg-ink/85" style={{ width: `${w}%` }} />
        ))}
      </div>
      <p className="mt-4 border-t border-ink/10 pt-3 text-sm text-ink-soft">
        This answer quoted a document that has since been deleted, so its text was removed.
      </p>
    </div>
  );
}
