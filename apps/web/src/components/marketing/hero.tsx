"use client";

import { useGSAP } from "@gsap/react";
import {
  ClockCounterClockwiseIcon,
  FilePdfIcon,
  LockKeyIcon,
  QuotesIcon,
  SealCheckIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import gsap from "gsap";
import Image from "next/image";
import { useRef } from "react";
import { AnswerPreview } from "./answer-preview";
import { CtaLink } from "./cta-link";

gsap.registerPlugin(useGSAP);

const PROMISES = [
  { icon: LockKeyIcon, label: "Private to you" },
  { icon: QuotesIcon, label: "Cited to the page" },
  { icon: TrashIcon, label: "Delete means gone" },
];

export function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);
        gsap
          .timeline({ defaults: { ease: "expo.out", duration: 1 } })
          .from(q("[data-reveal]"), { y: 24, autoAlpha: 0, stagger: 0.08 })
          // The highlighter sweep is the product's idea: we mark the exact words that matter.
          .from(
            q("[data-marker]"),
            { backgroundSize: "0% 100%", duration: 1.1, ease: "power2.inOut" },
            0.5,
          )
          .from(q("[data-art]"), { y: 40, autoAlpha: 0, scale: 0.96, duration: 1.4 }, 0.2)
          .from(q("[data-chip]"), { y: 12, autoAlpha: 0, stagger: 0.15, duration: 0.8 }, 0.9);
        // Gentle float on the lens and chips: depth, and a hint that this is live, not a screenshot.
        gsap.to(q("[data-float]"), {
          y: -12,
          rotation: -1.5,
          duration: 4,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
        gsap.to(q("[data-chip]"), {
          y: (i: number) => (i % 2 ? 8 : -8),
          duration: 3.2,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          stagger: 0.4,
          delay: 1.8,
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative overflow-hidden pt-28 pb-20 md:pt-36 md:pb-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:56px_56px] opacity-60 [mask-image:radial-gradient(75%_60%_at_60%_30%,black,transparent)]" />
        <div className="absolute -top-40 right-[-10%] size-[720px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--primary)_22%,transparent),transparent)]" />
        <div className="absolute top-60 -left-40 size-[520px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--highlight)_28%,transparent),transparent)] opacity-60 dark:opacity-30" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 md:px-8 lg:grid-cols-[1.02fr_1fr]">
        <div>
          <p
            data-reveal
            className="inline-flex items-center gap-2 rounded-full border bg-card/70 py-1.5 pr-4 pl-2 text-sm font-medium backdrop-blur"
          >
            <span className="grid size-6 place-items-center rounded-full bg-primary-soft text-primary">
              <SealCheckIcon weight="fill" className="size-4" />
            </span>
            Every sentence backed by a source
          </p>
          <h1
            data-reveal
            className="mt-7 text-5xl leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-6xl lg:text-7xl"
          >
            Ask your documents. Get answers you can{" "}
            <span
              data-marker
              className="rounded-md bg-[linear-gradient(var(--highlight),var(--highlight))] bg-no-repeat px-1.5 text-highlight-foreground [background-position:0_88%] [background-size:100%_100%] [box-decoration-break:clone]"
            >
              check
            </span>
            .
          </h1>
          <p
            data-reveal
            className="mt-7 max-w-[52ch] text-lg leading-relaxed text-pretty text-muted-foreground"
          >
            ViralLens IQ reads your contracts, policies and reports, answers in plain language, and
            shows the exact passage behind every sentence. If the answer isn't in your files, it
            tells you so.
          </p>
          <div data-reveal className="mt-9 flex flex-wrap items-center gap-3">
            <CtaLink href="/sign-up">Start free</CtaLink>
            <CtaLink href="#how" variant="secondary">
              See how it works
            </CtaLink>
          </div>
          <ul data-reveal className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-muted-foreground">
            {PROMISES.map(({ icon: PromiseIcon, label }) => (
              <li key={label} className="flex items-center gap-2">
                <PromiseIcon weight="duotone" className="size-5 text-primary" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div data-art className="relative mx-auto h-[520px] w-full max-w-[600px] sm:h-[580px]">
          <div data-float className="absolute top-0 right-0 w-[62%] max-w-[380px]">
            <Image
              src="/images/hero-lens.webp"
              alt=""
              width={1031}
              height={913}
              priority
              className="h-auto w-full drop-shadow-[0_30px_40px_rgb(20_30_80/0.18)]"
            />
          </div>
          <AnswerPreview className="absolute bottom-0 left-0 z-10" />
          <div
            data-chip
            className="absolute top-[12%] left-[4%] z-20 flex items-center gap-2 rounded-xl border bg-card/90 px-3 py-2 text-sm shadow-[var(--shadow-soft)] backdrop-blur"
          >
            <FilePdfIcon weight="duotone" className="size-5 text-primary" />
            <span>
              <span className="font-medium">142 pages</span>
              <span className="text-muted-foreground"> · 18 tables</span>
            </span>
          </div>
          <div
            data-chip
            className="absolute top-[19%] right-[1%] z-20 flex items-center gap-2 rounded-xl border bg-card/90 px-3 py-2 text-sm shadow-[var(--shadow-soft)] backdrop-blur"
          >
            <ClockCounterClockwiseIcon weight="duotone" className="size-5 text-primary" />
            <span>
              <span className="font-medium">Version 2</span>
              <span className="text-muted-foreground"> is the one quoted</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
