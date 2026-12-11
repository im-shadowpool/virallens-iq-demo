import { LogoMark } from "@/components/brand/logo";
import { CtaLink } from "./cta-link";

export function FinalCta() {
  return (
    <section className="px-5 pb-24 md:px-8 md:pb-32">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#2343C9,#4A72F0_55%,#6C8DF7)] px-6 py-16 text-center text-white md:py-24">
        <div
          aria-hidden
          className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgb(255_255_255/0.25)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.25)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(60%_70%_at_50%_40%,black,transparent)]"
        />
        <div className="relative">
          <LogoMark className="mx-auto size-14 drop-shadow-xl" />
          <h2 className="mx-auto mt-6 max-w-[18ch] text-4xl font-semibold tracking-[-0.035em] text-balance md:text-6xl">
            Bring your first document.
          </h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-lg text-white/85">
            Free during the preview. Sign up with email or Google and ask your first question in a
            minute.
          </p>
          <div className="mt-9 flex justify-center">
            <CtaLink
              href="/sign-up"
              className="bg-white text-[#1d3bb8] shadow-[0_18px_40px_-14px_rgb(0_0_0/0.45)] hover:shadow-[0_22px_48px_-14px_rgb(0_0_0/0.5)] [&>span:last-child]:bg-[#1d3bb8]/10"
            >
              Create your account
            </CtaLink>
          </div>
        </div>
      </div>
    </section>
  );
}
