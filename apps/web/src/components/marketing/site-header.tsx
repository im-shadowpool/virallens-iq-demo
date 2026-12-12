"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { CtaLink, RollLabel } from "./cta-link";

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#privacy", label: "Privacy" },
  { href: "#questions", label: "Questions" },
];

/**
 * A floating pill, detached from the edge. On phones it tucks away while you read down the page
 * and comes back as soon as you scroll up. The menu is a full sheet whose links slide up in order.
 */
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const header = useRef<HTMLElement>(null);
  // Section links point into the homepage; from the auth pages they go there first.
  const onHome = usePathname().replace(/\/$/, "") === "";
  const nav = NAV.map((item) => ({ ...item, href: onHome ? item.href : `/${item.href}` }));

  // Hide on scroll down, show on scroll up. Writes a data attribute only when the direction flips.
  useEffect(() => {
    let last = window.scrollY;
    let hidden = false;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const next = y > 160 && y > last + 2 ? true : y < last - 2 ? false : hidden;
        last = y;
        if (next !== hidden && header.current) {
          hidden = next;
          header.current.dataset.hidden = String(next);
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header
      ref={header}
      data-hidden="false"
      className="pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-3 transition-transform duration-500 ease-(--ease-expo) data-[hidden=true]:max-md:-translate-y-[120%] md:px-10 md:pt-4"
    >
      <div className="pointer-events-auto mx-auto flex h-16 max-w-[1200px] items-center gap-2 rounded-full bg-sheet/92 pr-2 pl-5 shadow-[0_1px_0_rgb(20_17_42/0.05),0_10px_30px_-14px_rgb(42_31_92/0.3)] ring-1 ring-ink/8 backdrop-blur-md">
        <Link
          href="/"
          aria-label="ViralLens IQ home"
          className="mr-auto flex items-center self-stretch rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo"
        >
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center md:flex">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative rounded-full px-4 py-2 text-ink-soft transition-colors duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-indigo"
            >
              <RollLabel>{item.label}</RollLabel>
            </a>
          ))}
        </nav>
        <Link
          href="/sign-in"
          className="group hidden rounded-full px-4 py-2 font-medium text-ink transition-colors hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-indigo md:block"
        >
          <RollLabel>Sign in</RollLabel>
        </Link>
        <CtaLink href="/sign-up" size="md" className="hidden sm:inline-flex">
          Start free
        </CtaLink>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
          className="relative z-10 grid size-12 place-items-center rounded-full text-ink transition-colors hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-indigo md:hidden"
        >
          <span aria-hidden className="relative block h-3 w-5">
            <span
              className={cn(
                "absolute left-0 h-0.5 w-5 rounded-full bg-current transition-transform duration-500 ease-(--ease-expo)",
                open ? "top-[5px] rotate-45" : "top-0",
              )}
            />
            <span
              className={cn(
                "absolute left-0 h-0.5 w-5 rounded-full bg-current transition-transform duration-500 ease-(--ease-expo)",
                open ? "top-[5px] -rotate-45" : "top-[10px]",
              )}
            />
          </span>
        </button>
      </div>

      <div
        id={menuId}
        hidden={!open}
        className="pointer-events-auto fixed inset-0 -z-10 flex flex-col bg-cream px-6 pt-28 pb-8 md:hidden"
      >
        <nav aria-label="Mobile" className="flex flex-col">
          {[...nav, { href: "/sign-in", label: "Sign in" }].map((item, i) => (
            <span key={item.href} className="overflow-hidden border-b border-ink/10">
              <a
                href={item.href}
                onClick={() => setOpen(false)}
                className="block py-4 font-display text-4xl font-semibold tracking-[-0.03em] text-ink motion-safe:animate-[menu-in_0.7s_var(--ease-expo)_both]"
                style={{ animationDelay: `${80 + i * 60}ms` }}
              >
                {item.label}
              </a>
            </span>
          ))}
        </nav>
        <div className="mt-auto">
          <CtaLink href="/sign-up" className="w-full justify-between">
            Start free
          </CtaLink>
          <p className="mt-4 text-ink-soft">Free during the preview. Your files stay private.</p>
        </div>
      </div>
    </header>
  );
}
