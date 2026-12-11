"use client";

import { GlobeHemisphereWestIcon, SealCheckIcon } from "@phosphor-icons/react/ssr";
import type { CSSProperties, ReactNode } from "react";
import { useRef } from "react";
import { Cite, InkLines, Marker, Sheet, Stamp } from "@/components/site/paper";
import { gsap, MQ, useGSAP } from "@/lib/motion";
import { CtaLink } from "./cta-link";

/** Where each piece of paper comes to rest around the headline (vw / vh from the centre). */
type Card = { x: number; y: number; r: number; w: number; node: ReactNode };

const CARDS: Card[] = [
  {
    x: -37,
    y: -27,
    r: -6,
    w: 250,
    node: (
      <Sheet className="p-4" header={<span>harbor-lease-v2.pdf</span>}>
        <p className="font-paper text-[15px] leading-snug">
          ...a <Marker>late fee of $75 for each day</Marker> it remains unpaid...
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
        <p className="leading-snug font-medium">
          $75 a day, up to $600 a month.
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
      <Sheet className="aspect-[1/1.05] p-4" style={{ backgroundColor: "#f2ebdc" }}>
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
    y: 4,
    r: -5,
    w: 290,
    node: (
      <div className="grid place-items-center rounded-[16px] bg-sheet p-5 shadow-[var(--shadow-sheet-lift)] ring-1 ring-ink/8">
        <Stamp tone="coral" className="-rotate-6 whitespace-nowrap">
          No answer, on purpose
        </Stamp>
      </div>
    ),
  },
  {
    x: -30,
    y: 31,
    r: -3,
    w: 250,
    node: (
      <Sheet className="p-4" header={<span>Lease notes</span>}>
        <ul className="list-disc pl-4 font-paper text-[15px] leading-snug marker:text-indigo">
          <li>Rent $2,400, due on the 1st</li>
          <li>60 days notice to end</li>
        </ul>
      </Sheet>
    ),
  },
  {
    x: 31,
    y: 31,
    r: 4,
    w: 250,
    node: (
      <div className="rounded-[16px] border border-dashed border-ink/25 bg-sheet p-4 text-ink shadow-[var(--shadow-sheet)]">
        <p className="flex items-center gap-2 font-medium">
          <GlobeHemisphereWestIcon className="size-5 text-indigo" /> Beyond your documents
        </p>
        <InkLines className="mt-3" widths={[92, 70]} />
      </div>
    ),
  },
  {
    x: -15,
    y: -33,
    r: 2,
    w: 210,
    node: (
      <div className="rounded-[14px] bg-sheet px-4 py-3 text-ink shadow-[var(--shadow-sheet)] ring-1 ring-ink/8">
        <p lang="hi" className="leading-snug">
          हर दिन $75 <Cite n={1} />
        </p>
        <p className="mt-1 text-sm text-ink-soft">Answer in Hindi</p>
      </div>
    ),
  },
  {
    x: 4,
    y: 41,
    r: -2,
    w: 230,
    node: (
      <Sheet className="p-0">
        <table className="w-full font-paper text-[15px]">
          <tbody>
            <tr className="border-b border-ink/10">
              <td className="px-3 py-1.5 font-semibold">Days late</td>
              <td className="px-3 py-1.5 font-semibold">Fee per day</td>
            </tr>
            <tr>
              <td className="px-3 py-1.5">6 or more</td>
              <td className="px-3 py-1.5">$75</td>
            </tr>
          </tbody>
        </table>
      </Sheet>
    ),
  },
];

/**
 * The last word: pieces of paper from every scene fly in from the far distance as you scroll and
 * settle around the question. On phones and with reduced motion they are simply not shown, or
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
            className="pointer-events-none absolute top-1/2 left-1/2 size-[min(90vw,980px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(124_42_232/0.22),rgb(50_1_198/0.1)_45%,rgb(251_100_67/0.08)_70%,transparent)]"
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
              Free during the preview, with 5 GB of private storage. Bring one file and one
              question.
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
