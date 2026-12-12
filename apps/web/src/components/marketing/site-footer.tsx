"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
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
 * A dark panel set into the page. Its content sits in the same centred box as every section; the
 * name runs across the bottom at the full width of the panel (measured, so it fits any font and
 * width exactly). The letters rise into place once as the footer comes into view.
 */
export function SiteFooter() {
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLParagraphElement>(null);

  // Size the wordmark so it spans the panel: measure at 100px, then scale to the space available.
  useEffect(() => {
    const outer = box.current;
    const text = word.current;
    if (!outer || !text) return;
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        text.style.fontSize = "100px";
        const natural = text.offsetWidth;
        const space = outer.clientWidth * 0.94;
        if (natural > 0) text.style.fontSize = `${(100 * space) / natural}px`;
      });
    };
    fit();
    document.fonts?.ready.then(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const word = root.current?.querySelector<HTMLElement>("[data-wordmark]");
        if (!word) return;
        const split = SplitText.create(word, {
          type: "chars",
          mask: "chars",
          charsClass: "wm-char",
          aria: "auto",
        });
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
          className="pointer-events-none absolute -bottom-1/3 left-1/2 h-[70%] w-[120%] -translate-x-1/2 bg-[radial-gradient(50%_50%_at_50%_50%,rgb(124_42_232/0.32),rgb(50_1_198/0.16)_50%,transparent)]"
        />
        <div className="relative mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-14 px-5 pt-14 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:px-10 md:pt-20">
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

        <div className="relative mt-16 border-t border-cream/12">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-5 py-5 text-sm text-cream/60 sm:flex-row sm:justify-between md:px-10">
            <p>© 2026 ViralLens IQ</p>
            <p>A preview. Please don't upload anything confidential.</p>
          </div>
        </div>

        <div
          ref={box}
          className="relative flex justify-center pt-4 pb-[3.2vw] [container-type:inline-size]"
          aria-hidden
        >
          <p
            ref={word}
            data-wordmark
            className="w-max font-display text-[17cqw] leading-[0.8] font-bold tracking-[-0.05em] whitespace-nowrap text-cream [font-stretch:88%]"
          >
            ViralLens IQ
          </p>
        </div>
      </div>
    </footer>
  );
}
