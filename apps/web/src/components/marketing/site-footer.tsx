import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:px-8">
        <Logo />
        <p className="text-muted-foreground md:ml-6">Answers you can verify.</p>
        <nav aria-label="Footer" className="flex gap-5 text-muted-foreground md:ml-auto">
          <a href="#faq" className="hover:text-foreground">
            FAQ
          </a>
          <Link href="/sign-in" className="hover:text-foreground">
            Sign in
          </Link>
          <Link href="/sign-up" className="hover:text-foreground">
            Create account
          </Link>
        </nav>
      </div>
    </footer>
  );
}
