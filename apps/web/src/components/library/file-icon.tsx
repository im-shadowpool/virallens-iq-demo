import { FileDocIcon, FileMdIcon, FilePdfIcon, FileTxtIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export function FileIcon({ mimeType, className }: { mimeType: string; className?: string }) {
  const Icon =
    mimeType === "application/pdf"
      ? FilePdfIcon
      : mimeType.includes("wordprocessingml")
        ? FileDocIcon
        : mimeType === "text/markdown"
          ? FileMdIcon
          : FileTxtIcon;
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary",
        className,
      )}
    >
      <Icon weight="duotone" className="size-5" />
    </span>
  );
}
