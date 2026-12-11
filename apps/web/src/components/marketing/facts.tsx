"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const FACTS = [
  { value: 5, suffix: " GB", label: "of private cloud storage, free" },
  { value: 500, suffix: "", label: "pages per document, scans included" },
  { value: 11, suffix: "", label: "languages: English and 10 Indian" },
  { value: 100, suffix: "%", label: "of quotes checked against the file" },
];

export function Facts() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        for (const el of gsap.utils.toArray<HTMLElement>("[data-count]", root.current)) {
          const end = Number(el.dataset.count);
          const counter = { v: 0 };
          gsap.to(counter, {
            v: end,
            duration: 1.6,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
            onUpdate: () => {
              el.textContent = String(Math.round(counter.v));
            },
          });
        }
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-label="Limits and guarantees" className="border-y bg-muted/40">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-5 md:grid-cols-4 md:px-8">
        {FACTS.map((f) => (
          <div key={f.label} className="py-10 md:px-6">
            <dt className="sr-only">{f.label}</dt>
            <dd>
              <span className="text-4xl font-semibold tracking-[-0.04em] tabular-nums md:text-5xl">
                <span data-count={f.value}>{f.value}</span>
                {f.suffix}
              </span>
              <span aria-hidden className="mt-2 block text-muted-foreground">
                {f.label}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
