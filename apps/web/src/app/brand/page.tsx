import type { Metadata } from "next";
import Link from "next/link";
import { AnimatedMark } from "@/components/brand/animated-mark";
import { Logo, LogoMark, type LogoVariant } from "@/components/brand/logo-mark";
import { Button, buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Brand" };

const MARKS: { variant: LogoVariant; name: string; idea: string }[] = [
  {
    variant: "page",
    name: "Cited line",
    idea: "The lens over a page. One line is highlighted: the passage the answer came from.",
  },
  {
    variant: "lens",
    name: "Citation dot",
    idea: "A Q drawn as a lens. The dot is where light catches the glass, and a footnote marker.",
  },
  {
    variant: "check",
    name: "Verified",
    idea: "The lens framing a check mark. The promise in one symbol: answers you can verify.",
  },
];

const SWATCHES = [
  { name: "Background", token: "bg-bg" },
  { name: "Surface", token: "bg-surface" },
  { name: "Surface 2", token: "bg-surface-2" },
  { name: "Line", token: "bg-line" },
  { name: "Ink", token: "bg-ink" },
  { name: "Ink 2", token: "bg-ink-2" },
  { name: "Lens Blue", token: "bg-accent" },
  { name: "Highlight", token: "bg-highlight" },
];

/** Living style guide: logo candidates, colour tokens, type and controls in both themes. */
export default function BrandPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 md:px-8 md:py-16">
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
      </header>

      <h1 className="mt-14 text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Brand</h1>
      <p className="mt-4 max-w-[60ch] text-ink-2">
        Three candidates for the mark. Each draws itself the same way: the lens traces, the handle
        follows, then the evidence lands. Reload the page to replay.
      </p>

      <section aria-label="Logo candidates" className="mt-10 grid gap-5 md:grid-cols-3">
        {MARKS.map(({ variant, name, idea }) => (
          <article
            key={variant}
            className="flex flex-col rounded-[var(--radius-surface)] border border-line bg-surface p-6"
          >
            <div className="grid h-40 place-items-center rounded-[var(--radius-control)] bg-surface-2">
              <AnimatedMark variant={variant} className="size-20 text-ink" />
            </div>
            <h2 className="mt-5 text-lg font-semibold">{name}</h2>
            <p className="mt-2 text-ink-2">{idea}</p>
            <div className="mt-5 flex items-center gap-4 border-t border-line pt-5">
              <LogoMark variant={variant} className="size-4 text-ink" />
              <LogoMark variant={variant} className="size-6 text-ink" />
              <Logo variant={variant} />
            </div>
          </article>
        ))}
      </section>

      <section aria-labelledby="colour-title" className="mt-16">
        <h2 id="colour-title" className="text-2xl font-semibold tracking-[-0.02em]">
          Colour
        </h2>
        <p className="mt-2 max-w-[60ch] text-ink-2">
          Cool neutrals and one accent. Highlight is reserved for cited passages, nothing else.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {SWATCHES.map((s) => (
            <div key={s.name}>
              <div
                className={`h-20 rounded-[var(--radius-control)] border border-line ${s.token}`}
              />
              <p className="mt-2 text-sm text-ink-2">{s.name}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="type-title" className="mt-16">
        <h2 id="type-title" className="text-2xl font-semibold tracking-[-0.02em]">
          Type
        </h2>
        <div className="mt-6 space-y-5 rounded-[var(--radius-surface)] border border-line bg-surface p-6">
          <p className="text-5xl font-semibold tracking-[-0.035em]">Find it. Check it.</p>
          <p className="text-2xl font-semibold tracking-[-0.02em]">Section heading in Geist</p>
          <p className="max-w-[65ch]">
            Body text is 16px with a 1.6 line height on every screen, phones included. The late fee
            is{" "}
            <mark className="rounded bg-highlight px-1 text-highlight-ink">
              $50 per day after the fifth business day
            </mark>
            <sup className="ml-0.5 font-mono text-xs text-accent">[2]</sup>, which is how a cited
            passage looks.
          </p>
          <p className="font-mono text-sm text-ink-2">Geist Mono for ids, page numbers and code.</p>
        </div>
      </section>

      <section aria-labelledby="controls-title" className="mt-16">
        <h2 id="controls-title" className="text-2xl font-semibold tracking-[-0.02em]">
          Controls
        </h2>
        <div className="mt-6 grid gap-6 rounded-[var(--radius-surface)] border border-line bg-surface p-6 md:grid-cols-2">
          <div className="flex flex-wrap items-start gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Link href="/" className={buttonClasses("secondary")}>
              Back home
            </Link>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="demo-email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="demo-email"
              type="email"
              placeholder="you@company.com"
              aria-describedby="demo-email-help"
              className="h-11 rounded-[var(--radius-control)] border border-line-strong bg-bg px-3.5 text-base placeholder:text-ink-3 focus-visible:border-accent"
            />
            <p id="demo-email-help" className="text-sm text-ink-3">
              We'll send a link to confirm it's you.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
