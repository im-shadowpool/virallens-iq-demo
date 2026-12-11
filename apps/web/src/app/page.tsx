import Link from "next/link";
import { AnimatedMark } from "@/components/brand/animated-mark";
import { Logo } from "@/components/brand/logo-mark";
import { SetupStatus } from "@/components/system/setup-status";
import { Button, buttonClasses } from "@/components/ui/button";

/**
 * Phase 1 home: brand + live setup status while the product is being built.
 * The full landing page replaces this in Phase 5.
 */
export default function HomePage() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-5 md:px-8">
        <Logo />
        <nav aria-label="Main">
          <Link href="/brand" className={buttonClasses("ghost", "h-10 px-3")}>
            Brand
          </Link>
        </nav>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-12 px-5 py-12 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-20">
        <div>
          <AnimatedMark className="size-16 text-ink md:size-20" />
          <h1 className="mt-8 max-w-[14ch] text-5xl font-semibold leading-[1.02] tracking-[-0.035em] md:text-6xl lg:text-7xl">
            Answers you can verify.
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-ink-2">
            Upload contracts, policies and reports. Ask in plain language. Every answer points to
            the exact page it came from.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button disabled title="Sign-up arrives in Phase 2">
              Get started
            </Button>
            <Link href="/brand" className={buttonClasses("secondary")}>
              See the brand
            </Link>
          </div>
        </div>

        <SetupStatus />
      </main>

      <footer className="mx-auto w-full max-w-7xl px-5 py-8 text-sm text-ink-3 md:px-8">
        ViralLens IQ
      </footer>
    </div>
  );
}
