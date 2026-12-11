import {
  FileDocIcon,
  FileImageIcon,
  FileMdIcon,
  FilePdfIcon,
  FileTxtIcon,
  GlobeIcon,
} from "@phosphor-icons/react";
import type { DocumentSummary } from "@viq/shared";
import { cn } from "@/lib/utils";

export function FileIcon({ mimeType, className }: { mimeType: string; className?: string }) {
  const Icon =
    mimeType === "application/pdf"
      ? FilePdfIcon
      : mimeType.includes("wordprocessingml")
        ? FileDocIcon
        : mimeType === "text/markdown"
          ? FileMdIcon
          : mimeType.startsWith("image/")
            ? FileImageIcon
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

/** A document's icon: a globe for saved web pages, otherwise by file type. */
export function DocIcon({ doc, className }: { doc: DocumentSummary; className?: string }) {
  return doc.sourceUrl ? (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary",
        className,
      )}
    >
      <GlobeIcon weight="duotone" className="size-5" />
    </span>
  ) : (
    <FileIcon mimeType={doc.latest.mimeType} className={className} />
  );
}
