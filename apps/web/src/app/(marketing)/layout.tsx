import type { Viewport } from "next";
import type { ReactNode } from "react";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { siteFontVariables } from "@/lib/fonts";

export const viewport: Viewport = { themeColor: "#FFF9EE" };

/** Homepage shell: the site's paper world (tokens, fonts) and smooth scrolling. */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`site flex flex-1 flex-col ${siteFontVariables}`}>
      <SmoothScroll>{children}</SmoothScroll>
    </div>
  );
}
