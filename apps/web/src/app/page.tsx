import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { AnswerPreview } from "@/components/marketing/answer-preview";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto grid min-h-[100dvh] w-full max-w-6xl items-center gap-12 px-5 py-10 md:grid-cols-2">
      <div>
        <Logo />
        <h1 className="mt-10 text-5xl font-semibold tracking-[-0.04em]">Answers you can verify.</h1>
        <p className="mt-4 max-w-[46ch] text-lg text-muted-foreground">
          Upload documents, ask questions, see the exact passage behind every answer.
        </p>
        <div className="mt-8 flex gap-3">
          <Button size="lg" asChild>
            <Link href="/sign-up">Get started</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
      </div>
      <AnswerPreview />
    </main>
  );
}
