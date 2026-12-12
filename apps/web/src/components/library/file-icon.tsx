import {
  FileDocIcon,
  FileImageIcon,
  FileMdIcon,
  FilePdfIcon,
  FileTxtIcon,
  GlobeIcon,
  type Icon,
} from "@phosphor-icons/react";
import type { DocumentSummary } from "@viq/shared";
import { cn } from "@/lib/utils";

/** What a file is, for icons, filters and labels. */
export type FileKind = "pdf" | "word" | "markdown" | "text" | "image" | "web";

export const FILE_KINDS: Record<FileKind, { label: string; plural: string; icon: Icon }> = {
  pdf: { label: "PDF", plural: "PDFs", icon: FilePdfIcon },
  word: { label: "Word", plural: "Word documents", icon: FileDocIcon },
  markdown: { label: "Markdown", plural: "Markdown", icon: FileMdIcon },
  text: { label: "Text", plural: "Text files", icon: FileTxtIcon },
  image: { label: "Image", plural: "Photos and scans", icon: FileImageIcon },
  web: { label: "Web page", plural: "Web pages", icon: GlobeIcon },
};

export function kindOfMime(mimeType: string): FileKind {
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType.includes("wordprocessingml")) return "word";
  if (mimeType === "text/markdown") return "markdown";
  if (mimeType.startsWith("image/")) return "image";
  return "text";
}

/** A saved web page is a web page, whatever format the page came in. */
export const kindOfDoc = (d: Pick<DocumentSummary, "sourceUrl" | "latest">): FileKind =>
  d.sourceUrl ? "web" : kindOfMime(d.latest.mimeType);

const TILE = {
  xs: "size-6 rounded-md [&>svg]:size-3.5",
  sm: "size-8 rounded-lg [&>svg]:size-4",
  md: "size-10 rounded-xl [&>svg]:size-5",
  lg: "size-12 rounded-xl [&>svg]:size-6",
} as const;

export function KindIcon({
  kind,
  size = "md",
  className,
}: {
  kind: FileKind;
  size?: keyof typeof TILE;
  className?: string;
}) {
  const Glyph = FILE_KINDS[kind].icon;
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center bg-primary-soft text-primary",
        TILE[size],
        className,
      )}
    >
      <Glyph weight="duotone" />
    </span>
  );
}

export function FileIcon({
  mimeType,
  size,
  className,
}: {
  mimeType: string;
  size?: keyof typeof TILE;
  className?: string;
}) {
  return <KindIcon kind={kindOfMime(mimeType)} size={size} className={className} />;
}

/** A document's icon: a globe for saved web pages, otherwise by file type. */
export function DocIcon({
  doc,
  size,
  className,
}: {
  doc: Pick<DocumentSummary, "sourceUrl" | "latest">;
  size?: keyof typeof TILE;
  className?: string;
}) {
  return <KindIcon kind={kindOfDoc(doc)} size={size} className={className} />;
}
