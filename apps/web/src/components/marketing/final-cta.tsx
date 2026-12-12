"use client";

import { SealCheckIcon } from "@phosphor-icons/react/ssr";
import type { CSSProperties, ReactNode } from "react";
import { useRef } from "react";
import { Cite, InkLines, Marker, Sheet } from "@/components/site/paper";
import { gsap, MQ, useGSAP } from "@/lib/motion";
import { CtaLink } from "./cta-link";
import { LIBRARY, PAPER } from "./samples";

/** Where each piece of paper comes to rest around the headline (vw / vh from the centre). */
type Card = { x: number; y: number; r: number; w: number; node: ReactNode };

const CARDS: Card[] = [
  {
    x: -37,
    y: -27,
    r: -6,
    w: 260,
    node: (
      <Sheet className="p-4" header={<span>{PAPER.file}</span>}>
        <p className="font-paper text-[15px] leading-snug">
          ...students in the later-start group <Marker>slept a mean of 34 minutes longer</Marker>{" "}
          per night...
        </p>
      </Sheet>
    ),
  },
  {
    x: 36,
    y: -29,
    r: 5,
    w: 260,
    node: (
      <div className="rounded-[16px] bg-sheet p-4 text-ink shadow-[var(--shadow-sheet-lift)] ring-1 ring-ink/8">
        <p className="text-sm text-ink-soft">How much longer did they sleep?</p>
        <p className="mt-1 leading-snug font-medium">
          34 minutes more a night.
          <Cite n={1} />
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft">
          <SealCheckIcon weight="fill" className="size-4 text-indigo" /> Quote found
        </p>
      </div>
    ),
  },
  {
    x: -41,
    y: 6,
    r: 4,
    w: 220,
    node: (
      <Sheet
        className="aspect-[1/1.05] p-4"
        style={{ backgroundColor: "#f2ebdc" }}
        header={<span>{LIBRARY.scan}</span>}
      >
        <span className="relative block">
          <InkLines widths={[80, 94, 70]} />
          <span className="absolute -inset-1.5 rounded-[3px] border-[1.5px] border-dashed border-indigo" />
        </span>
        <span className="mt-4 block font-mono text-sm text-indigo">Read with OCR</span>
      </Sheet>
    ),
  },
  {
    x: 39,
    y: 5,
    r: -5,
    w: 270,
    node: (
      <div className="flex flex-col items-end gap-2">
        <p className="rounded-[14px] rounded-br-[4px] bg-indigo px-4 py-2.5 text-cream shadow-[var(--shadow-sheet)]">
          How many students took part?
        </p>
        <p className="rounded-[14px] rounded-bl-[4px] bg-sheet px-4 py-2.5 text-ink shadow-[var(--shadow-sheet-lift)] ring-1 ring-ink/8">
          410, ages 14 to 17.
          <Cite n={2} />
        </p>
      </div>
    ),
  },
  {
    x: -30,
    y: 31,
    r: -3,
    w: 250,
    node: (
      <Sheet className="p-4" header={<span>Sleep study notes</span>}>
        <ul className="list-disc pl-4 font-paper text-[15px] leading-snug marker:text-indigo">
          <li>12-week trial, 410 students</li>
          <li>Bedtimes did not change</li>
        </ul>
      </Sheet>
    ),
  },
  {
    x: 31,
    y: 31,
    r: 4,
    w: 240,
    node: (
      <Sheet className="p-4" header={<span>{LIBRARY.review}</span>}>
        <p className="font-paper text-[15px] font-semibold">
          2. Prior work
          <Cite n={3} />
        </p>
        <InkLines className="mt-3" widths={[92, 76, 84]} />
      </Sheet>
    ),
  },
  {
    x: -15,
    y: -33,
    r: 2,
    w: 220,
    node: (
      <div className="rounded-[14px] bg-sheet px-4 py-3 text-ink shadow-[var(--shadow-sheet)] ring-1 ring-ink/8">
        <p lang="hi" className="leading-snug">
          हर रात औसतन 34 मिनट ज़्यादा नींद <Cite n={1} />
        </p>
        <p className="mt-1 text-sm text-ink-soft">Answer in Hindi</p>
      </div>
    ),
  },
  {
    x: 4,
    y: 41,
    r: -2,
    w: 250,
    node: (
      <Sheet className="p-0">
        <table className="w-full font-paper text-[15px]">
          <tbody>
            <tr className="border-b border-ink/10">
              <td className="px-3 py-1.5 font-semibold">Start time</td>
              <td className="px-3 py-1.5 font-semibold">Mean sleep</td>
            </tr>
            <tr>
              <td className="px-3 py-1.5">8:50</td>
              <td className="px-3 py-1.5">7 h 42 min</td>
            </tr>
          </tbody>
        </table>
      </Sheet>
    ),
  },
];

/**
 * The last word: documents and the answers drawn from them fly in from the far distance as you
 * scroll and settle around the question. On phones and with reduced motion they are simply not shown, or
 * shown at rest, and the call to action stands on its own.
 */
export function FinalCta() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: "[data-cta-track]",
            start: "top 65%",
            end: "bottom bottom",
            scrub: 0.4,
          },
        });
        // Depth and fade run on separate curves: a card stays invisible while it is still small
        // and near the centre (behind the headline), and appears as it moves out to its place.
        tl.from("[data-fly]", { z: -2600, duration: 1, ease: "power2.out", stagger: 0.08 })
          .from("[data-fly]", { opacity: 0, duration: 1, ease: "expo.in", stagger: 0.08 }, 0)
          .from(
            "[data-cta-copy]",
            { scale: 0.92, opacity: 0.55, duration: 0.6, ease: "power2.out" },
            0,
          )
          .from("[data-cta-halo]", { scale: 0.4, opacity: 0, duration: 0.9 }, 0.1)
          .to({}, { duration: 0.35 });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="cta-title" className="relative bg-cream">
      <div data-cta-track className="relative stage:h-[260svh]">
        <div className="top-0 grid min-h-[80svh] place-items-center overflow-clip px-5 py-28 stage:sticky stage:h-[100svh] stage:py-0">
          <div
            aria-hidden
            data-cta-halo
            className="pointer-events-none absolute top-1/2 left-1/2 size-[min(90vw,980px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(124_42_232/0.18),rgb(50_1_198/0.08)_50%,transparent)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 hidden [perspective:1100px] [transform-style:preserve-3d] stage:block"
          >
            {CARDS.map((c, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative layout
                key={i}
                className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]"
                style={
                  {
                    width: `min(${c.w}px, 18vw)`,
                    transform: `translate(-50%, -50%) translate(${c.x}vw, ${c.y}vh) rotate(${c.r}deg)`,
                  } as CSSProperties
                }
              >
                <div data-fly>{c.node}</div>
              </div>
            ))}
          </div>

          <div data-cta-copy className="relative z-10 flex flex-col items-center text-center">
            <h2
              id="cta-title"
              className="max-w-[12ch] font-display text-[clamp(2.9rem,6.4vw,6.2rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-ink"
            >
              Ready to ask your documents?
            </h2>
            <p className="mt-6 max-w-[40ch] text-lg leading-relaxed text-ink-soft">
              PDFs, Word files, web pages, even scans read with OCR. Bring one file and one
              question; the answer shows you where it came from.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <CtaLink href="/sign-up" size="lg">
                Start free
              </CtaLink>
              <CtaLink href="/sign-in" variant="secondary" size="lg">
                Sign in
              </CtaLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
