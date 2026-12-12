import type { Viewport } from "next";
import type { ReactNode } from "react";
import { AuthProps } from "@/components/auth/auth-props";
import { SiteHeader } from "@/components/marketing/site-header";
import { siteFontVariables } from "@/lib/fonts";

export const viewport: Viewport = { themeColor: "#FFF9EE" };

/**
 * Auth pages: the homepage's header and paper background, with the form on one white sheet. On
 * large screens a few pieces of paper for the page you're on sit beside it.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`site relative flex min-h-[100dvh] flex-1 flex-col overflow-clip bg-cream ${siteFontVariables}`}
    >
      {/* Atmosphere only: a soft indigo and violet light behind the props. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_50%_at_78%_50%,rgb(124_42_232/0.12),transparent_70%),radial-gradient(34%_40%_at_70%_90%,rgb(50_1_198/0.08),transparent_70%)]"
      />
      <SiteHeader />
      <div className="relative mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-5 pt-28 pb-10 md:px-10 md:pt-32">
        <div className="grid flex-1 grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-20">
          <div className="mx-auto w-full max-w-[460px]">
            <main
              data-intro="rise"
              className="auth-sheet relative rounded-[18px] bg-sheet px-6 pt-10 pb-8 text-ink shadow-[var(--shadow-sheet-lift)] ring-1 ring-ink/8 sm:px-10 sm:pb-10"
            >
              {children}
            </main>
            <p className="mt-6 px-2 text-center text-sm leading-relaxed text-ink-soft">
              Your files are private to your account and deleted for real when you delete them.
            </p>
          </div>

          <AuthProps />
        </div>
      </div>
    </div>
  );
}
