"use client";

import { SealCheckIcon } from "@phosphor-icons/react/ssr";
import type { CSSProperties, ReactNode } from "react";
import { useRef } from "react";
import { Cite, FileTag, InkLines, Marker, Sheet } from "@/components/site/paper";
import { gsap, MQ, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { CtaLink } from "./cta-link";
import { LIBRARY, PAPER } from "./samples";

const at = (i: number, extra?: Record<string, string>) => ({ "--i": i, ...extra }) as CSSProperties;

/**
 * First viewport: the promise centred, and a fan of research files resting along the bottom edge.
 * The copy rises in first, then the pages are dealt (CSS, so it plays at first paint). Scrolling
 * away lifts the pages and fades them out, outer ones first, while the indigo band slides over.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.stage, () => {
        const scrub = {
          trigger: root.current,
          start: "top top",
          end: "75% top",
          scrub: true,
        } as const;
        // Pages drift up and apart, the outer ones leaving first, then fade out.
        gsap.to("[data-hero-doc]", {
          yPercent: -18,
          xPercent: (_i, el: HTMLElement) => Number(el.dataset.spread ?? 0),
          rotation: (_i, el: HTMLElement) => Number(el.dataset.turn ?? 0),
          opacity: 0,
          ease: "power1.in",
          stagger: { each: 0.06, from: "edges" },
          scrollTrigger: scrub,
        });
        // The copy settles back as the indigo band covers it.
        gsap.to("[data-hero-copy]", {
          scale: 0.94,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
        gsap.to("[data-hero-dim]", {
          opacity: 0.24,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="hero-title"
      className="relative top-0 flex min-h-[100svh] flex-col overflow-clip stage:sticky stage:h-[100svh]"
    >
      {/* Atmosphere only: indigo and violet light rising from behind the pages. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(48%_42%_at_50%_100%,rgb(124_42_232/0.16),transparent_72%),radial-gradient(40%_36%_at_50%_86%,rgb(50_1_198/0.1),transparent_70%)]"
      />

      <div
        data-hero-copy
        className="relative mx-auto flex w-full max-w-[1280px] flex-col items-center px-5 pt-32 text-center md:px-10 md:pt-36 stage:pt-[clamp(7.5rem,17svh,10.5rem)]"
      >
        <h1
          id="hero-title"
          className="font-display text-[clamp(2.6rem,5.4vw,5.2rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-ink"
        >
          <span data-intro="rise" className="block" style={at(0)}>
            Ask your documents.
          </span>
          <span data-intro="rise" className="block text-indigo" style={at(1)}>
            Check every answer.
          </span>
        </h1>
        <p
          data-intro="rise"
          style={at(2)}
          className="mt-6 max-w-[50ch] text-lg leading-relaxed text-pretty text-ink-soft md:text-xl"
        >
          Upload papers, reports and contracts, then ask in plain words. Every answer points to the
          exact line it came from.
        </p>
        <div
          data-intro="rise"
          style={at(3)}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <CtaLink href="/sign-up">Start free</CtaLink>
          <CtaLink href="#how" variant="secondary">
            See how it works
          </CtaLink>
        </div>
      </div>

      <HeroDocs />

      <div
        aria-hidden
        data-hero-dim
        className="pointer-events-none absolute inset-0 bg-ink opacity-0"
      />
    </section>
  );
}

/** One page in the fan: placed by the outer box, moved by GSAP, dealt in by CSS. */
function Doc({
  x,
  top,
  turn,
  spread,
  deal,
  className,
  children,
}: {
  x: string;
  top: string;
  turn: number;
  spread: number;
  deal: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("absolute", className)}
      style={{ left: `calc(50% + ${x})`, top, transform: `translateX(-50%) rotate(${turn}deg)` }}
    >
      <div data-hero-doc data-spread={spread} data-turn={turn > 0 ? 4 : turn < 0 ? -4 : 0}>
        <div
          data-intro="deal"
          style={at(4 + deal, { "--deal-r": `${turn * 1.6}deg`, "--deal-x": "0px" })}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function HeroDocs() {
  return (
    <figure
      aria-label={`Sample: a page of ${PAPER.file} with the cited sentence highlighted, among other research files`}
      className="relative mx-auto mt-14 min-h-[300px] w-full max-w-[1280px] flex-1 sm:min-h-[340px] stage:mt-12 stage:min-h-[260px]"
    >
      <Doc
        x="-36%"
        top="74px"
        turn={-9}
        spread={-30}
        deal={0}
        className="hidden w-[clamp(180px,18vw,250px)] md:block"
      >
        <Sheet
          className="aspect-[1/1.3] p-5"
          style={{ backgroundColor: "#f2ebdc" }}
          header={<span className="truncate">{LIBRARY.scan}</span>}
        >
          <span className="relative block">
            <InkLines widths={[74, 92, 84, 60]} />
            <span className="absolute -inset-x-2 -inset-y-1.5 rounded-[3px] border-[1.5px] border-dashed border-indigo/60" />
          </span>
          <span className="mt-5 grid grid-cols-3 gap-2" aria-hidden>
            {Array.from({ length: 9 }, (_, n) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: static table cells
                key={n}
                className={cn("h-1.5 rounded-full", n < 3 ? "bg-ink/28" : "bg-ink/14")}
              />
            ))}
          </span>
          <span className="mt-5 block">
            <FileTag>OCR</FileTag>
          </span>
        </Sheet>
      </Doc>

      <Doc
        x="-19%"
        top="28px"
        turn={-4}
        spread={-16}
        deal={1}
        className="w-[clamp(170px,22vw,290px)] max-sm:left-[18%]!"
      >
        <Sheet
          className="aspect-[1/1.3] p-5"
          header={<span className="truncate">{LIBRARY.review}</span>}
        >
          <p className="font-paper text-[15px] font-semibold">2. Prior work</p>
          <InkLines className="mt-3" widths={[94, 86, 90, 72, 88, 64]} />
        </Sheet>
      </Doc>

      <Doc
        x="19%"
        top="28px"
        turn={4}
        spread={16}
        deal={2}
        className="w-[clamp(170px,22vw,290px)] max-sm:left-[82%]!"
      >
        <Sheet
          className="aspect-[1/1.3] p-5"
          header={<span className="ml-auto truncate">{LIBRARY.methods}</span>}
        >
          <p className="font-paper text-[15px] font-semibold">A. Sleep diaries</p>
          <InkLines className="mt-3" widths={[88, 94, 70, 90, 82, 58]} />
        </Sheet>
      </Doc>

      <Doc
        x="36%"
        top="74px"
        turn={9}
        spread={30}
        deal={3}
        className="hidden w-[clamp(180px,18vw,250px)] md:block"
      >
        <Sheet className="aspect-[1/1.3] p-5" header={<span>{LIBRARY.notes}</span>}>
          <p className="font-mono text-sm text-ink-soft"># Week 6 check-in</p>
          <InkLines className="mt-3" widths={[80, 66, 90, 74]} />
          <p className="mt-4 font-mono text-sm text-ink-soft">- diaries: 92% returned</p>
        </Sheet>
      </Doc>

      {/* The cited page, in front. */}
      <Doc x="0%" top="0px" turn={0} spread={0} deal={4} className="z-10 w-[min(86vw,470px)]">
        <Sheet
          className="min-h-[540px] p-6 sm:p-7"
          header={
            <>
              <span className="truncate">{PAPER.file}</span>
              <span className="shrink-0">
                p. {PAPER.page} of {PAPER.pages}
              </span>
            </>
          }
          dogEar
        >
          <p className="font-paper text-lg leading-snug font-semibold">{PAPER.section}</p>
          <p className="mt-2 font-paper text-[16px] leading-[1.65] text-ink/85">
            {PAPER.before}
            <Marker data-intro="mark">{PAPER.quote}</Marker>
            <Cite n={1} className="ml-1" />
            {PAPER.after}
          </p>
          <table className="mt-4 w-full font-paper text-[15px]">
            <tbody>
              {PAPER.table.map((row, r) => (
                <tr key={row[0]} className="border-b border-ink/10 last:border-0">
                  {row.map((cell, c) => (
                    <td
                      // biome-ignore lint/suspicious/noArrayIndexKey: fixed table columns
                      key={c}
                      className={cn(
                        "py-1.5 pr-2",
                        r === 0 ? "font-semibold" : "text-ink/80",
                        c === 2 && "text-right",
                      )}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Sheet>
        <span
          data-intro="pop"
          style={at(0)}
          className="absolute -top-4 -right-3 flex items-center gap-1.5 rounded-full bg-sheet py-1.5 pr-3.5 pl-2 text-sm text-ink shadow-[var(--shadow-sheet-lift)] ring-1 ring-ink/8 sm:-right-10"
        >
          <SealCheckIcon weight="fill" className="size-5 text-indigo" />
          Quote found word for word
        </span>
      </Doc>
    </figure>
  );
}
