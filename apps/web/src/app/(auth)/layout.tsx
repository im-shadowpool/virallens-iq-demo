import Link from "next/link";
import type React from "react";
import { Logo } from "@/components/brand/logo";
import { AnswerPreview } from "@/components/marketing/answer-preview";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="w-fit" aria-label="ViralLens IQ home">
          <Logo />
        </Link>
        <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          {children}
        </main>
        <p className="text-sm text-subtle-foreground">
          Your files are private to your account and deleted for real when you delete them.
        </p>
      </div>

      <aside className="relative hidden overflow-hidden border-l bg-muted/50 lg:flex lg:items-center lg:justify-center">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_20%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_70%),radial-gradient(50%_40%_at_20%_90%,color-mix(in_oklch,var(--primary)_10%,transparent),transparent_70%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(70%_60%_at_50%_45%,black,transparent)]"
        />
        <div className="relative flex w-full max-w-[480px] flex-col gap-8 px-10">
          <AnswerPreview />
          <div>
            <p className="text-2xl font-semibold tracking-[-0.02em]">
              Every answer shows its source.
            </p>
            <p className="mt-2 max-w-[42ch] text-muted-foreground">
              When your documents don't say, ViralLens IQ tells you so instead of guessing.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
