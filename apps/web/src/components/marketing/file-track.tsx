"use client";

import { CheckIcon } from "@phosphor-icons/react/ssr";
import type { CSSProperties, ReactNode } from "react";
import { useRef } from "react";
import { cardStack } from "@/lib/card-stack";
import { gsap, MQ, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { BriefVisual, TableVisual, UploadVisual, VersionVisual } from "./file-track-visuals";

type Tone = "cream" | "indigo" | "sheet" | "night";

type Chapter = {
  id: string;
  label: string;
  title: string;
  body: string;
  points: string[];
  tone: Tone;
  visual: ReactNode;
};

const CHAPTERS: Chapter[] = [
  {
    id: "upload",
    label: "Upload",
    title: "Bring the files you already have.",
    body: "PDF, Word, text, Markdown or a photo of a page. Paste a web address and a copy of the page is saved too.",
    points: [
      "Up to 25 MB and 500 pages a file",
      "10 files at a time",
      "The type is checked from the file itself, not its name",
    ],
    tone: "cream",
    visual: <UploadVisual />,
  },
  {
    id: "tables",
    label: "Passages",
    title: "Tables stay whole.",
    body: "Passages follow the document's own headings and keep their page. A long table is split between rows, never through one.",
    points: [
      "About 320 tokens a passage",
      "Each passage keeps its heading trail",
      "The header row comes along on every split",
    ],
    tone: "indigo",
    visual: <TableVisual />,
  },
  {
    id: "brief",
    label: "Brief",
    title: "Know what's inside before you ask.",
    body: "Every upload gets a brief, so a 14-page paper someone else wrote makes sense in a minute.",
    points: [
      "Summary, people and key facts with their pages",
      "An outline of the document",
      "Questions it can answer",
    ],
    tone: "sheet",
    visual: <BriefVisual />,
  },
  {
    id: "versions",
    label: "Versions",
    title: "Upload v2. Answers move with it.",
    body: "The old version keeps answering until the new one is ready. Then it is swapped in one step.",
    points: [
      "No gap while the new version is read",
      "Old passages leave search for good",
      "Only the current version is ever quoted",
    ],
    tone: "night",
    visual: <VersionVisual />,
  },
];

const TONES: Record<Tone, { face: string; label: string; body: string; tick: string }> = {
  cream: {
    face: "bg-cream-deep text-ink",
    label: "text-indigo",
    body: "text-ink-soft",
    tick: "bg-indigo text-cream",
  },
  indigo: {
    face: "bg-indigo text-cream",
    label: "text-cream/75",
    body: "text-cream/80",
    tick: "bg-cream text-indigo",
  },
  sheet: {
    face: "bg-sheet text-ink ring-1 ring-ink/8",
    label: "text-indigo",
    body: "text-ink-soft",
    tick: "bg-indigo text-cream",
  },
  night: {
    face: "bg-night text-cream",
    label: "text-cream/70",
    body: "text-cream/75",
    tick: "bg-cream text-night",
  },
};

/**
 * "What happens to a file": four cards that stack as you scroll on large screens. Each sticks just
 * under the header, a step lower than the last, and the one it covers shrinks and dims. Each
 * card's prop plays its step (files fan out, the table splits, facts fill in, v2 slides over v1)
 * as the card arrives. Short windows, phones and reduced motion get the cards as a plain list.
 */
export function FileTrack() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        const list = root.current?.querySelector<HTMLElement>("[data-stack]");
        if (!list) return;
        const stop = cardStack(list, { top: () => 100, step: 14, scale: 0.93, dim: 0.4 });

        const arrive = (id: string) => ({
          trigger: `[data-chapter="${id}"]`,
          start: "top 85%",
          end: "top 25%",
          scrub: true,
        });

        gsap.fromTo(
          '[data-chapter="upload"] [data-fan-root]',
          { "--fan": 0 },
          { "--fan": 1, ease: "power2.out", scrollTrigger: arrive("upload") },
        );
        gsap.from('[data-chapter="upload"] [data-link-chip]', {
          y: -40,
          opacity: 0,
          ease: "power2.out",
          scrollTrigger: arrive("upload"),
        });
        gsap.from('[data-chapter="tables"] [data-chunk="b"]', {
          y: -70,
          ease: "power2.out",
          scrollTrigger: arrive("tables"),
        });
        gsap.from('[data-chapter="tables"] [data-cut]', {
          opacity: 0,
          scaleX: 0.3,
          ease: "power2.out",
          scrollTrigger: arrive("tables"),
        });
        gsap.from('[data-chapter="brief"] [data-fact]', {
          opacity: 0,
          x: -16,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: arrive("brief"),
        });
        gsap.from('[data-chapter="versions"] [data-v2]', {
          x: 160,
          y: -60,
          rotation: 6,
          opacity: 0,
          ease: "power2.out",
          scrollTrigger: arrive("versions"),
        });
        gsap.to('[data-chapter="versions"] [data-v1]', {
          opacity: 0.6,
          scale: 0.96,
          ease: "none",
          scrollTrigger: arrive("versions"),
        });
        return stop;
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="how"
      aria-labelledby="track-title"
      className="relative scroll-mt-20 bg-cream py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="max-w-[760px]">
          <p className="font-mono text-sm tracking-[0.06em] text-indigo uppercase">How it works</p>
          <h2
            id="track-title"
            className="mt-4 font-display text-[clamp(2.5rem,4.6vw,4.4rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-ink"
          >
            What happens to a file.
          </h2>
          <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-ink-soft">
            From the moment it lands, every file is read for one purpose: answers you can check
            against it.
          </p>
        </div>

        <ol data-stack className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-5 md:mt-16">
          {CHAPTERS.map((c, i) => {
            const tone = TONES[c.tone];
            return (
              <li key={c.id} data-card data-chapter={c.id} style={{ "--n": i } as CSSProperties}>
                <article
                  data-card-face
                  aria-labelledby={`chapter-${c.id}`}
                  className={cn(
                    "relative grid origin-top grid-cols-[minmax(0,1fr)] items-center gap-10 overflow-hidden rounded-[18px] p-6 sm:p-8 md:p-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14 lg:p-12 stage:min-h-[min(600px,calc(100svh-150px))]",
                    tone.face,
                  )}
                >
                  <div>
                    <p className={cn("font-mono text-sm tabular-nums", tone.label)}>
                      0{i + 1} · {c.label}
                    </p>
                    <h3
                      id={`chapter-${c.id}`}
                      className="mt-4 font-display text-[clamp(2rem,3.2vw,3rem)] leading-[1.06] font-semibold tracking-[-0.03em]"
                    >
                      {c.title}
                    </h3>
                    <p className={cn("mt-4 max-w-[44ch] text-lg leading-relaxed", tone.body)}>
                      {c.body}
                    </p>
                    <ul className="mt-6 flex flex-col gap-2.5">
                      {c.points.map((p) => (
                        <li key={p} className="flex items-start gap-3">
                          <span
                            className={cn(
                              "mt-0.5 grid size-5.5 shrink-0 place-items-center rounded-full",
                              tone.tick,
                            )}
                          >
                            <CheckIcon weight="bold" className="size-3.5" />
                          </span>
                          <span className="leading-relaxed">{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div aria-hidden className="min-w-0">
                    {c.visual}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
