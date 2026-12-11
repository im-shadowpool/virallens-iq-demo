"use client";

import Link from "next/link";
import { useRef } from "react";
import { LogoMark } from "@/components/brand/logo";
import { gsap, MQ, SplitText, useGSAP } from "@/lib/motion";
import { CtaLink } from "./cta-link";

const GROUPS = [
  {
    title: "Product",
    links: [
      { href: "#how", label: "How it works" },
      { href: "#privacy", label: "Privacy" },
      { href: "#questions", label: "Questions" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/sign-up", label: "Create account" },
      { href: "/sign-in", label: "Sign in" },
      { href: "/forgot-password", label: "Reset password" },
    ],
  },
];

function FooterLink({ href, label }: { href: string; label: string }) {
  const cls =
    "relative inline-block py-1 text-cream/75 transition-colors duration-200 hover:text-cream after:absolute after:inset-x-0 after:bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 after:ease-(--ease-expo) hover:after:scale-x-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream";
  return href.startsWith("#") ? (
    <a href={href} className={cls}>
      {label}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {label}
    </Link>
  );
}

/**
 * A dark panel set into the page, with the name across the bottom at the full width of the panel.
 * The letters rise into place once as the footer comes into view.
 */
export function SiteFooter() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const word = root.current?.querySelector<HTMLElement>("[data-wordmark]");
        if (!word) return;
        const split = SplitText.create(word, { type: "chars", mask: "chars", aria: "auto" });
        gsap.from(split.chars, {
          yPercent: 105,
          ease: "power3.out",
          stagger: 0.035,
          duration: 1.1,
          scrollTrigger: { trigger: word, start: "top 95%", once: true },
        });
        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <footer ref={root} className="p-2 md:p-3">
      <div className="relative overflow-clip rounded-[18px] bg-night text-cream">
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-1/3 left-1/2 h-[70%] w-[120%] -translate-x-1/2 bg-[radial-gradient(50%_50%_at_50%_50%,rgb(124_42_232/0.32),rgb(50_1_198/0.16)_45%,rgb(251_100_67/0.08)_70%,transparent)]"
        />
        <div className="relative grid grid-cols-[minmax(0,1fr)] gap-14 px-6 pt-14 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:px-12 md:pt-16">
          <div>
            <LogoMark className="size-10" />
            <p className="mt-6 max-w-[16ch] font-display text-[clamp(2rem,3.4vw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]">
              Answers you can check.
            </p>
            <div className="mt-8">
              <CtaLink href="/sign-up" variant="light">
                Start free
              </CtaLink>
            </div>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8">
            {GROUPS.map((g) => (
              <div key={g.title}>
                <p className="font-mono text-sm text-cream/50">{g.title}</p>
                <ul className="mt-4 flex flex-col gap-1.5">
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <FooterLink {...l} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="relative mt-16 flex flex-col gap-2 border-t border-cream/12 px-6 py-5 text-sm text-cream/60 sm:flex-row sm:justify-between md:px-12">
          <p>© 2026 ViralLens IQ</p>
          <p>A preview. Please don't upload anything confidential.</p>
        </div>

        <div className="relative [container-type:inline-size]" aria-hidden>
          <p
            data-wordmark
            className="px-[2.5cqw] pb-[1.5cqw] font-display text-[18.2cqw] leading-[0.8] font-bold tracking-[-0.055em] whitespace-nowrap text-cream [font-stretch:78%]"
          >
            ViralLens IQ
          </p>
        </div>
      </div>
    </footer>
  );
}
