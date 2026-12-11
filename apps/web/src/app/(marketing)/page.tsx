import type { Metadata } from "next";
import { Abstain } from "@/components/marketing/abstain";
import { AnswerScene } from "@/components/marketing/answer-scene";
import { FileTrack } from "@/components/marketing/file-track";
import { FinalCta } from "@/components/marketing/final-cta";
import { Hero } from "@/components/marketing/hero";
import { Manifesto } from "@/components/marketing/manifesto";
import { Outputs } from "@/components/marketing/outputs";
import { Privacy } from "@/components/marketing/privacy";
import { Questions } from "@/components/marketing/questions";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export const metadata: Metadata = {
  title: { absolute: "ViralLens IQ · Ask your documents. Check every answer." },
  description:
    "Upload contracts, policies and reports, then ask in plain words. Every answer cites the exact passage it came from, and when your documents don't say, it tells you so.",
  openGraph: {
    title: "ViralLens IQ · Ask your documents. Check every answer.",
    description:
      "Answers from your own documents, with every quote checked word for word against its source.",
    type: "website",
  },
};

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="fixed top-3 left-3 z-[60] -translate-y-24 rounded-full bg-indigo px-4 py-2 text-cream focus-visible:translate-y-0"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        <div className="relative">
          <Hero />
          {/* The indigo page slides up over the hero and carries the story to the first scene. */}
          <div className="relative z-10 px-2 md:px-3">
            <div className="rounded-[18px] bg-indigo">
              <Manifesto />
              <FileTrack />
            </div>
          </div>
        </div>
        <AnswerScene />
        <Abstain />
        <Privacy />
        <Outputs />
        <Questions />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
