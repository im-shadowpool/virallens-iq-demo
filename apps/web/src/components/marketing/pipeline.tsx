"use client";

import { useGSAP } from "@gsap/react";
import {
  ArrowsMergeIcon,
  BookOpenTextIcon,
  CloudArrowUpIcon,
  type Icon,
  SealCheckIcon,
} from "@phosphor-icons/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ReactNode, useRef } from "react";
import { SectionHeading } from "./section-heading";

gsap.registerPlugin(useGSAP, ScrollTrigger);

function Chip({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "primary" | "highlight";
}) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    primary: "bg-primary-soft text-primary",
    highlight: "bg-highlight text-highlight-foreground",
  };
  return (
    <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

const STEPS: { icon: Icon; title: string; body: string; visual: ReactNode }[] = [
  {
    icon: CloudArrowUpIcon,
    title: "Upload",
    body: "Drop in PDFs, Word files, text or Markdown. Up to 25 MB and 500 pages each.",
    visual: (
      <div className="flex flex-wrap gap-1.5">
        <Chip tone="primary">.pdf</Chip>
        <Chip>.docx</Chip>
        <Chip>.txt</Chip>
        <Chip>.md</Chip>
      </div>
    ),
  },
  {
    icon: BookOpenTextIcon,
    title: "Read",
    body: "We split it by its own headings, keep every table whole and remember each page number.",
    visual: (
      <div className="space-y-1.5 text-xs">
        <p className="font-mono text-muted-foreground">§4 Payments › 4.2 Late fees</p>
        <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md border bg-border">
          {["Day", "Fee", "Cap", "6+", "$50", "$500"].map((c, i) => (
            <span key={c} className={`bg-card px-1.5 py-1 ${i < 3 ? "font-semibold" : ""}`}>
              {c}
            </span>
          ))}
        </div>
      </div>
    ),
  },
  {
    icon: ArrowsMergeIcon,
    title: "Search",
    body: "Your question is matched by meaning and by exact words, then the best passages are re-ranked.",
    visual: (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="h-1.5 w-16 rounded-full bg-primary/70" /> meaning
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="h-1.5 w-10 rounded-full bg-chart-2" /> exact words
        </div>
        <Chip tone="primary">top 8 passages</Chip>
      </div>
    ),
  },
  {
    icon: SealCheckIcon,
    title: "Answer and check",
    body: "The answer cites a passage for each claim. We then confirm every quote really is in your file.",
    visual: (
      <p className="text-sm leading-relaxed">
        <Chip tone="highlight">"$50 for each day"</Chip>{" "}
        <span className="inline-flex items-center gap-1 font-medium text-success">
          <SealCheckIcon weight="fill" className="size-4" /> found, p. 14
        </span>
      </p>
    ),
  },
];

export function Pipeline() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);
        const tl = gsap.timeline({
          scrollTrigger: { trigger: q("[data-steps]")[0], start: "top 75%", once: true },
          defaults: { ease: "expo.out" },
        });
        tl.from(q("[data-line]"), { scaleX: 0, scaleY: 0, duration: 1.4, ease: "power2.inOut" })
          .from(q("[data-step]"), { y: 32, autoAlpha: 0, duration: 0.9, stagger: 0.15 }, 0.2)
          .from(
            q("[data-node]"),
            { scale: 0.4, autoAlpha: 0, duration: 0.6, stagger: 0.15, ease: "back.out(2)" },
            0.3,
          );
        // A document "packet" travels the pipeline on a loop: the moving part of the diagram.
        gsap.fromTo(
          q("[data-packet]"),
          { left: "0%", autoAlpha: 0 },
          {
            keyframes: [
              { autoAlpha: 1, duration: 0.3 },
              { left: "100%", duration: 3.6, ease: "none" },
              { autoAlpha: 0, duration: 0.3 },
            ],
            repeat: -1,
            repeatDelay: 0.8,
            delay: 1.5,
          },
        );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="how" className="scroll-mt-20 py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="From a 200-page PDF to a sourced answer in seconds."
        >
          No setup, no prompts to learn. Upload, ask, and check the passage yourself.
        </SectionHeading>

        <div data-steps className="relative mt-16">
          <div
            aria-hidden
            className="absolute top-7 right-[12.5%] left-[12.5%] hidden h-px lg:block"
          >
            <div
              data-line
              className="h-full origin-left bg-[linear-gradient(90deg,var(--primary),var(--chart-2),var(--primary))] opacity-40"
            />
            <span
              data-packet
              className="invisible absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_0_6px_color-mix(in_oklch,var(--primary)_20%,transparent),0_0_24px_var(--primary)]"
            />
          </div>
          <div aria-hidden className="absolute top-7 bottom-7 left-7 w-px lg:hidden">
            <div
              data-line
              className="h-full origin-top bg-[linear-gradient(var(--primary),var(--chart-2))] opacity-40"
            />
          </div>

          <ol className="grid gap-6 lg:grid-cols-4">
            {STEPS.map(({ icon: StepIcon, title, body, visual }, i) => (
              <li
                key={title}
                className="relative flex gap-5 lg:flex-col lg:items-center lg:text-center"
              >
                <div
                  data-node
                  className="relative z-10 grid size-14 shrink-0 place-items-center rounded-2xl border bg-card text-primary shadow-[var(--shadow-soft)]"
                >
                  <StepIcon weight="duotone" className="size-7" />
                  <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-primary font-mono text-xs font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                </div>
                <div
                  data-step
                  className="flex-1 rounded-2xl border bg-card p-5 lg:w-full lg:text-left"
                >
                  <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
                  <p className="mt-1.5 text-muted-foreground">{body}</p>
                  <div className="mt-4 border-t pt-4">{visual}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
