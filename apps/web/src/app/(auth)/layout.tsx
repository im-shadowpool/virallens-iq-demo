import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";
import type { Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AuthProps } from "@/components/auth/auth-props";
import { Logo } from "@/components/brand/logo";
import { siteFontVariables } from "@/lib/fonts";

export const viewport: Viewport = { themeColor: "#3201C6" };

/**
 * Auth pages: one cream sheet of paper on the indigo desk, the logo stamped across its top edge.
 * On large screens a few pieces of paper for the page you're on sit beside it.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`site relative flex min-h-[100dvh] flex-1 flex-col overflow-clip bg-indigo p-2 sm:p-3 ${siteFontVariables}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_55%_at_85%_20%,rgb(124_42_232/0.55),transparent_70%),radial-gradient(35%_40%_at_75%_95%,rgb(251_100_67/0.22),transparent_70%),radial-gradient(40%_50%_at_5%_100%,rgb(0_0_255/0.25),transparent_70%)]"
      />
      <div className="relative mx-auto flex w-full max-w-[1240px] flex-1 flex-col px-3 pt-4 pb-6 sm:px-6">
        <Link
          href="/"
          className="group inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-cream/85 transition-colors hover:bg-cream/10 hover:text-cream focus-visible:outline-2 focus-visible:outline-cream"
        >
          <ArrowLeftIcon className="size-4 transition-transform duration-300 ease-(--ease-expo) group-hover:-translate-x-0.5" />
          Back to home
        </Link>

        <div className="grid grid-cols-[minmax(0,1fr)] flex-1 items-center gap-12 py-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-20 lg:py-6">
          <div className="mx-auto w-full max-w-[460px]">
            <main
              data-intro="rise"
              className="auth-sheet relative rounded-[18px] bg-cream bg-[image:var(--grain)] px-6 pt-14 pb-8 text-ink shadow-[0_40px_80px_-20px_rgb(12_10_20/0.45),0_6px_18px_rgb(12_10_20/0.18)] sm:px-10 sm:pb-10"
            >
              <Link
                href="/"
                aria-label="ViralLens IQ home"
                className="absolute -top-5 left-6 -rotate-[4deg] rounded-[12px] bg-sheet px-3.5 py-2.5 shadow-[var(--shadow-sheet-lift)] ring-1 ring-ink/8 transition-transform duration-500 ease-(--ease-expo) hover:rotate-0 sm:left-10"
              >
                <Logo />
              </Link>
              {children}
            </main>
            <p className="mt-6 px-2 text-center text-sm leading-relaxed text-cream/75">
              Your files are private to your account and deleted for real when you delete them.
            </p>
          </div>

          <AuthProps />
        </div>
      </div>
    </div>
  );
}
