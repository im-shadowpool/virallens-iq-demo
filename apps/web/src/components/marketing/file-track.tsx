"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import { gsap, MQ, useGSAP } from "@/lib/motion";
import {
  BriefVisual,
  ScanVisual,
  SpaceVisual,
  TableVisual,
  UploadVisual,
  VersionVisual,
} from "./file-track-visuals";

type Panel = {
  id: string;
  rail: string;
  title: string;
  body: string;
  fact: string;
  visual: ReactNode;
};

const PANELS: Panel[] = [
  {
    id: "upload",
    rail: "Upload",
    title: "Bring the files you already have.",
    body: "PDF, Word, text, Markdown or a photo of a page. Paste a web address and a copy of the page is saved too. The type is checked from the file itself, not its name.",
    fact: "Up to 25 MB and 500 pages a file, 10 files at a time",
    visual: <UploadVisual />,
  },
  {
    id: "scans",
    rail: "Scans",
    title: "Scans and photos get read.",
    body: "Pages without a text layer are read by a vision model page by page, tables included, and keep their page numbers so citations still point to the right page.",
    fact: "Up to 40 scanned pages a file",
    visual: <ScanVisual />,
  },
  {
    id: "tables",
    rail: "Tables",
    title: "Tables stay whole.",
    body: "Passages follow the document's own headings and keep their page. A long table is split between rows, never through one, and its header row comes along every time.",
    fact: "About 320 tokens a passage, each with its heading trail",
    visual: <TableVisual />,
  },
  {
    id: "brief",
    rail: "Brief",
    title: "Know what's inside before you ask.",
    body: "Every upload gets a brief: what it is, who it involves, key facts with their pages, and questions it can answer. Handy for files someone else wrote.",
    fact: "Summary, parties, key facts, outline, suggested questions",
    visual: <BriefVisual />,
  },
  {
    id: "versions",
    rail: "Versions",
    title: "Upload v2. Answers move with it.",
    body: "The old version keeps answering until the new one is ready. Then it is swapped in one step, and the old passages leave search for good.",
    fact: "Only the current version is ever quoted",
    visual: <VersionVisual />,
  },
  {
    id: "spaces",
    rail: "Spaces",
    title: "Group files into spaces.",
    body: "Put documents and web pages under one name with your own instructions. Chats in a space search only its files. Instructions shape focus and tone, never the evidence rules.",
    fact: "Suggested questions come from the space's own files",
    visual: <SpaceVisual />,
  },
];

/**
 * "What happens to a file": a horizontal walk past six pages of the process, pinned while you
 * scroll on large screens. Each page's prop plays its step (scan line, table split, version swap)
 * as it crosses the middle of the screen. Phones and reduced motion get the same pages stacked.
 */
export function FileTrack() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        const el = root.current;
        const track = el?.querySelector<HTMLElement>("[data-track]");
        const pin = el?.querySelector<HTMLElement>("[data-pin]");
        if (!el || !track || !pin) return;
        const distance = () => track.scrollWidth - window.innerWidth;

        const move = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            pin: true,
            start: "top top",
            end: () => `+=${distance()}`,
            scrub: true,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              const i = Math.min(PANELS.length - 1, Math.floor(self.progress * PANELS.length));
              if (el.dataset.step !== String(i)) el.dataset.step = String(i);
            },
          },
        });
        gsap.fromTo(
          "[data-rail-fill]",
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: pin,
              start: "top top",
              end: () => `+=${distance()}`,
              scrub: true,
            },
          },
        );

        const inPanel = (id: string) => ({
          containerAnimation: move,
          trigger: `[data-panel="${id}"]`,
          start: "left 70%",
          end: "left 15%",
          scrub: true,
        });

        // Copy arrives a beat before its prop.
        for (const p of gsap.utils.toArray<HTMLElement>("[data-panel]")) {
          gsap.from(p.querySelectorAll("[data-copy]"), {
            y: 36,
            opacity: 0,
            stagger: 0.08,
            ease: "power2.out",
            scrollTrigger: {
              containerAnimation: move,
              trigger: p,
              start: "left 92%",
              end: "left 55%",
              scrub: true,
            },
          });
        }

        // Upload: the files fan out from a single pile, the web link drops in last.
        gsap.fromTo(
          '[data-panel="upload"] [data-fan-root]',
          { "--fan": 0 },
          { "--fan": 1, ease: "power2.out", scrollTrigger: inPanel("upload") },
        );
        gsap.from('[data-panel="upload"] [data-link-chip]', {
          y: -40,
          opacity: 0,
          ease: "power2.out",
          scrollTrigger: inPanel("upload"),
        });

        // Scans: one pass of the scan line; each region is boxed as the line reaches it.
        const scan = gsap.timeline({ scrollTrigger: inPanel("scans"), defaults: { ease: "none" } });
        scan
          .set('[data-panel="scans"] [data-scanline]', { opacity: 1 })
          .fromTo(
            '[data-panel="scans"] [data-scanline]',
            { y: 0 },
            {
              y: () =>
                (el.querySelector('[data-panel="scans"] [data-scan-sheet]')?.clientHeight ?? 400) -
                4,
              duration: 1,
            },
          )
          .from(
            '[data-panel="scans"] [data-box]',
            { clipPath: "inset(0 100% 0 0)", opacity: 0, stagger: 0.26, duration: 0.2 },
            0.08,
          )
          .to('[data-panel="scans"] [data-scanline]', { opacity: 0, duration: 0.08 });

        // Tables: the cut runs between rows and the second passage slides away with its header.
        gsap.from('[data-panel="tables"] [data-chunk="b"]', {
          y: -70,
          ease: "power2.out",
          scrollTrigger: inPanel("tables"),
        });
        gsap.from('[data-panel="tables"] [data-cut]', {
          opacity: 0,
          scaleX: 0.3,
          ease: "power2.out",
          scrollTrigger: inPanel("tables"),
        });

        // Brief: facts are filled in one by one.
        gsap.from('[data-panel="brief"] [data-fact]', {
          opacity: 0,
          x: -16,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: inPanel("brief"),
        });

        // Versions: v2 slides over v1.
        gsap.from('[data-panel="versions"] [data-v2]', {
          x: 160,
          y: -60,
          rotation: 6,
          opacity: 0,
          ease: "power2.out",
          scrollTrigger: inPanel("versions"),
        });
        gsap.to('[data-panel="versions"] [data-v1]', {
          opacity: 0.6,
          scale: 0.96,
          ease: "none",
          scrollTrigger: inPanel("versions"),
        });

        // Spaces: files drop into the folder.
        gsap.from('[data-panel="spaces"] [data-space-item]', {
          y: -30,
          opacity: 0,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: inPanel("spaces"),
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="how" aria-labelledby="track-title" data-step="0" className="relative">
      <div data-pin className="relative stage:h-[100svh] stage:overflow-hidden">
        <div
          data-track
          className="flex flex-col gap-24 px-6 pt-8 pb-28 md:px-14 stage:h-full stage:w-max stage:flex-row stage:items-center stage:gap-[7vw] stage:px-[6vw] stage:py-0 stage:will-change-transform"
        >
          <div className="max-w-[560px] shrink-0 stage:w-[min(38vw,560px)]">
            <h2
              id="track-title"
              className="font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-cream"
            >
              What happens to a file.
            </h2>
            <p className="mt-6 max-w-[40ch] text-lg leading-relaxed text-cream/80">
              From the moment it lands, every file is read for one purpose: answers you can check
              against it.
            </p>
          </div>

          {PANELS.map((p) => (
            <article
              key={p.id}
              data-panel={p.id}
              aria-labelledby={`panel-${p.id}`}
              className="grid grid-cols-[minmax(0,1fr)] shrink-0 items-center gap-10 md:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] stage:w-[min(86vw,1280px)] stage:gap-16"
            >
              <div>
                <h3
                  data-copy
                  id={`panel-${p.id}`}
                  className="font-display text-[clamp(2rem,3.2vw,3.1rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-cream"
                >
                  {p.title}
                </h3>
                <p data-copy className="mt-5 max-w-[42ch] text-lg leading-relaxed text-cream/82">
                  {p.body}
                </p>
                <p
                  data-copy
                  className="mt-6 inline-flex rounded-[10px] bg-cream/10 px-3.5 py-2 font-mono text-sm leading-snug text-cream ring-1 ring-cream/20"
                >
                  {p.fact}
                </p>
              </div>
              <div className="min-w-0">{p.visual}</div>
            </article>
          ))}
        </div>

        {/* Where you are in the walk. Large screens only, where the track is horizontal. */}
        <div aria-hidden className="absolute inset-x-[6vw] bottom-8 hidden stage:block">
          <div className="relative h-px bg-cream/20">
            <div data-rail-fill className="absolute inset-0 origin-left bg-cream" />
          </div>
          <ol className="mt-3 flex justify-between font-mono text-sm text-cream/50">
            {PANELS.map((p, i) => (
              <li key={p.id} data-rail={i} className="transition-colors duration-300">
                {p.rail}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
