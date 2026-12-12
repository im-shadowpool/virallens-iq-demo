import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Opens and closes its content with a height animation (CSS grid rows, so the real height is
 * used). Closed content is inert: not focusable, not read out.
 */
export function Collapse({
  open,
  children,
  className,
  id,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div id={id} data-open={open} inert={!open} className={cn("collapse-panel", className)}>
      <div>{children}</div>
    </div>
  );
}
