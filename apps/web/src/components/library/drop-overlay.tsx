import { CloudArrowUpIcon, FolderOpenIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/**
 * While files are dragged over the window: a frame around the whole screen and a label saying
 * where they'll go. The page stays visible (and clickable for drops) underneath, so a space's
 * folder can still be targeted; `target` names it while the pointer is over one.
 */
export function DropOverlay({
  show,
  label = "Drop to add to your library",
  target,
}: {
  show: boolean;
  label?: string;
  target?: string | null;
}) {
  return (
    <div
      aria-hidden={!show}
      className={cn(
        "pointer-events-none fixed inset-0 z-50 transition-opacity duration-200",
        show ? "opacity-100" : "opacity-0",
      )}
    >
      <div
        className={cn(
          "absolute inset-2 rounded-[22px] border-2 border-dashed bg-primary/[0.04] transition-[border-color,transform] duration-300 ease-out-expo md:inset-3",
          target ? "border-primary/40" : "border-primary",
          show ? "scale-100" : "scale-[0.99]",
        )}
      />
      <div
        className={cn(
          "absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-primary px-5 py-3 text-primary-foreground shadow-[var(--shadow-lift)] transition-transform duration-300 ease-out-expo",
          show ? "translate-y-0" : "translate-y-4",
        )}
      >
        {target ? (
          <FolderOpenIcon weight="fill" className="size-5 shrink-0" />
        ) : (
          <CloudArrowUpIcon weight="fill" className="size-5 shrink-0" />
        )}
        <span className="font-medium whitespace-nowrap">
          {target ? `Drop into ${target}` : label}
        </span>
      </div>
    </div>
  );
}
