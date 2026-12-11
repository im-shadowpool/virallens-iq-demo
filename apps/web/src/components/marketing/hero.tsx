"use client";

import { useRef } from "react";
import { Cite, InkLines, Marker, Sheet, Stamp } from "@/components/site/paper";
import { gsap, MQ, useGSAP } from "@/lib/motion";
import { AnswerCard } from "./answer-card";
import { CtaLink } from "./cta-link";
import { ANSWER, LEASE, QUESTION } from "./samples";

/**
 * First viewport: the promise on the left, the proof on the right. A stack of real sample pages,
 * the cited clause highlighted, and the checked answer that quotes it. The entrance is CSS (plays
 * once at first paint). Scrolling away fans the pages apart while the next sheet slides over.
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
          end: "bottom top",
          scrub: true,
        } as const;
        // Pages drift apart at different speeds: depth, and a hint the stack is made of real pages.
        gsap.to("[data-depth]", {
          yPercent: (_i, el: HTMLElement) => Number(el.dataset.depth) * -1,
          rotation: (_i, el: HTMLElement) => Number(el.dataset.turn ?? 0),
          ease: "none",
          scrollTrigger: scrub,
        });
        // The hero settles back as the indigo page covers it.
        gsap.to("[data-hero-body]", {
          scale: 0.94,
          transformOrigin: "50% 30%",
          ease: "none",
          scrollTrigger: scrub,
        });
        gsap.to("[data-hero-dim]", { opacity: 0.28, ease: "none", scrollTrigger: scrub });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="hero-title"
      className="relative top-0 overflow-clip stage:sticky stage:h-[100svh]"
    >
      {/* Atmosphere only: the brand's indigo, violet and coral as a soft light behind the pages. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(42%_48%_at_76%_42%,rgb(124_42_232/0.16),transparent_70%),radial-gradient(30%_34%_at_86%_70%,rgb(251_100_67/0.13),transparent_70%),radial-gradient(38%_42%_at_64%_22%,rgb(50_1_198/0.12),transparent_72%)]"
      />
      <div
        data-hero-body
        className="relative mx-auto grid grid-cols-[minmax(0,1fr)] h-full max-w-[1360px] items-center gap-14 px-5 pt-28 pb-16 md:px-10 lg:grid-cols-[1.2fr_1fr] lg:gap-10 lg:pt-24 lg:pb-10"
      >
        <div className="max-w-[700px]">
          <h1
            id="hero-title"
            className="font-display text-[clamp(2.6rem,4.5vw,4.6rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-ink"
          >
            <span data-intro="rise" className="block" style={{ "--i": 0 } as React.CSSProperties}>
              Ask your documents.
            </span>
            <span
              data-intro="rise"
              className="block text-indigo"
              style={{ "--i": 1 } as React.CSSProperties}
            >
              Check every answer.
            </span>
          </h1>
          <p
            data-intro="rise"
            style={{ "--i": 2 } as React.CSSProperties}
            className="mt-7 max-w-[46ch] text-lg leading-relaxed text-pretty text-ink-soft md:text-xl"
          >
            Upload contracts, policies and reports, then ask in plain words. Every answer points to
            the exact line it came from.
          </p>
          <div
            data-intro="rise"
            style={{ "--i": 3 } as React.CSSProperties}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <CtaLink href="/sign-up">Start free</CtaLink>
            <CtaLink href="#how" variant="secondary">
              See how it works
            </CtaLink>
          </div>
        </div>

        <HeroStack />
      </div>
      <div
        aria-hidden
        data-hero-dim
        className="pointer-events-none absolute inset-0 bg-ink opacity-0"
      />
    </section>
  );
}

function HeroStack() {
  return (
    <figure
      aria-label="Sample: a lease page with the late-fee clause highlighted, and the checked answer that cites it"
      className="relative mx-auto aspect-[1/1.42] w-full max-w-[560px] sm:aspect-square lg:max-w-[600px]"
    >
      {/* Back pages: other files in the library. Their labels stay readable above the front page. */}
      <div
        data-depth="12"
        data-turn="-3"
        className="absolute top-[3%] left-[2%] hidden w-[58%] sm:block"
      >
        <Sheet
          data-intro="deal"
          style={{ "--i": 0, "--deal-r": "-9deg" } as React.CSSProperties}
          className="aspect-[1/1.3] -rotate-[5deg]"
          header={<span>clinic-scan.pdf</span>}
        >
          <div className="relative">
            <InkLines widths={[72, 90, 84, 66]} />
            <span className="absolute -inset-x-2 -inset-y-1.5 rounded-[3px] border-[1.5px] border-dashed border-indigo/60" />
          </div>
          <InkLines className="mt-6" widths={[94, 80, 88, 70]} />
        </Sheet>
      </div>
      <div data-depth="22" data-turn="4" className="absolute top-0 right-0 hidden w-[60%] sm:block">
        <Sheet
          data-intro="deal"
          style={{ "--i": 1, "--deal-r": "10deg" } as React.CSSProperties}
          className="aspect-[1/1.3] rotate-[7deg]"
          header={<span className="ml-auto">handbook.md</span>}
        >
          <InkLines widths={[86, 94, 70, 90, 62, 88, 76, 92, 58]} />
        </Sheet>
      </div>

      {/* The cited page. */}
      <div
        data-depth="5"
        data-turn="1"
        className="absolute top-0 left-[2%] w-[94%] sm:top-[17%] sm:left-[16%] sm:w-[70%]"
      >
        <Sheet
          data-intro="deal"
          style={{ "--i": 2, "--deal-r": "4deg" } as React.CSSProperties}
          className="rotate-[1.5deg] p-7"
          header={
            <>
              <span className="truncate">{LEASE.file}</span>
              <span className="shrink-0">p. {LEASE.page}</span>
            </>
          }
          dogEar
        >
          <div className="flex items-start justify-between gap-3">
            <p className="font-paper text-lg font-semibold">{LEASE.clauseTitle}</p>
            <Stamp
              data-intro="pop"
              style={{ "--i": 0 } as React.CSSProperties}
              className="-mt-1 shrink-0 rotate-[5deg] px-2 py-1"
            >
              Current version
            </Stamp>
          </div>
          <p className="mt-2 font-paper text-[15px] leading-[1.65] text-ink/85">
            {LEASE.before}
            <Marker data-intro="mark">{LEASE.quote}</Marker>
            <Cite n={1} className="ml-1" />
            {LEASE.after}
          </p>
          <table className="mt-4 hidden w-full font-paper text-[15px] sm:table">
            <tbody>
              {[LEASE.table[0], LEASE.table[2]].map((row, r) => (
                <tr key={row[0]} className="border-b border-ink/10 last:border-0">
                  {row.map((cell, c) => (
                    <td
                      // biome-ignore lint/suspicious/noArrayIndexKey: fixed table columns
                      key={c}
                      className={`py-1.5 pr-2 ${r === 0 ? "font-semibold" : "text-ink/80"}`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Sheet>
      </div>

      <div
        data-depth="-6"
        className="absolute right-0 bottom-0 w-[88%] sm:-bottom-[9%] sm:-left-[5%] sm:w-[62%] sm:min-w-[290px]"
      >
        <AnswerCard
          data-intro="rise"
          style={{ "--i": 6 } as React.CSSProperties}
          question={QUESTION}
          source={`p. ${LEASE.page}`}
        >
          {ANSWER}
          <Cite n={1} />
        </AnswerCard>
      </div>
    </figure>
  );
}
