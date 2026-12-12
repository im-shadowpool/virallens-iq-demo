"use client";

import {
  ArrowsDownUpIcon,
  CaretDownIcon,
  FolderSimplePlusIcon,
  FunnelSimpleIcon,
  GlobeIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  UploadSimpleIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { DocumentSummary } from "@viq/shared";
import { useEffect, useState } from "react";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { FILE_KINDS, type FileKind, kindOfDoc } from "./file-icon";

export const SORTS = {
  newest: "Newest first",
  oldest: "Oldest first",
  name: "Name A to Z",
  size: "Largest first",
} as const;
export type SortKey = keyof typeof SORTS;
export type KindFilter = FileKind | "all";

const SORT_KEY = "viq:library-sort";

/** Sort order, remembered in this browser. */
export function useSort() {
  const [sort, setSort] = useState<SortKey>("newest");
  useEffect(() => {
    const saved = localStorage.getItem(SORT_KEY);
    if (saved && saved in SORTS) setSort(saved as SortKey);
  }, []);
  return [
    sort,
    (s: SortKey) => {
      setSort(s);
      localStorage.setItem(SORT_KEY, s);
    },
  ] as const;
}

export function sortDocs(docs: DocumentSummary[], sort: SortKey) {
  const out = [...docs];
  switch (sort) {
    case "oldest":
      return out.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    case "name":
      return out.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" }));
    case "size":
      return out.sort((a, b) => b.latest.sizeBytes - a.latest.sizeBytes);
    default:
      return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
}

export function filterDocs(docs: DocumentSummary[], query: string, kind: KindFilter) {
  const q = query.trim().toLowerCase();
  return docs.filter(
    (d) =>
      (kind === "all" || kindOfDoc(d) === kind) &&
      (!q || d.title.toLowerCase().includes(q) || d.latest.filename.toLowerCase().includes(q)),
  );
}

/** Search by name, filter by kind, sort. Kinds only appear when the library has them. */
export function LibraryToolbar({
  docs,
  query,
  onQuery,
  kind,
  onKind,
  sort,
  onSort,
}: {
  docs: DocumentSummary[];
  query: string;
  onQuery: (q: string) => void;
  kind: KindFilter;
  onKind: (k: KindFilter) => void;
  sort: SortKey;
  onSort: (s: SortKey) => void;
}) {
  const present = (Object.keys(FILE_KINDS) as FileKind[]).filter((k) =>
    docs.some((d) => kindOfDoc(d) === k),
  );
  const KindGlyph = kind === "all" ? FunnelSimpleIcon : FILE_KINDS[kind].icon;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <InputGroup className="h-10 w-full rounded-[10px] bg-card sm:w-80">
        <InputGroupAddon>
          <MagnifyingGlassIcon />
        </InputGroupAddon>
        <InputGroupInput
          placeholder="Search by name"
          aria-label="Search by name"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onQuery("")}
        />
        {query ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => onQuery("")}>
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className={cn("h-10 gap-2 bg-card", kind !== "all" && "border-primary/50 text-primary")}
          >
            <KindGlyph />
            {kind === "all" ? "All types" : FILE_KINDS[kind].plural}
            <CaretDownIcon className="size-3.5 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel className="text-sm font-normal text-muted-foreground">
            Show
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup value={kind} onValueChange={(v) => onKind(v as KindFilter)}>
            <DropdownMenuRadioItem value="all">
              <FunnelSimpleIcon /> All types
            </DropdownMenuRadioItem>
            {present.map((k) => {
              const G = FILE_KINDS[k].icon;
              return (
                <DropdownMenuRadioItem key={k} value={k}>
                  <G /> {FILE_KINDS[k].plural}
                </DropdownMenuRadioItem>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="h-10 gap-2 bg-card">
            <ArrowsDownUpIcon />
            {SORTS[sort]}
            <CaretDownIcon className="size-3.5 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-52">
          <DropdownMenuLabel className="text-sm font-normal text-muted-foreground">
            Sort by
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup value={sort} onValueChange={(v) => onSort(v as SortKey)}>
            {(Object.keys(SORTS) as SortKey[]).map((s) => (
              <DropdownMenuRadioItem key={s} value={s}>
                {SORTS[s]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/**
 * The one "New" button: a space (folder), files, or a web page. Dropping files anywhere on the
 * screen is the main way in; this is for phones (no drag and drop) and keyboards.
 */
export function NewMenu({
  onSpace,
  onUpload,
  onLink,
  uploadLabel = "Upload files",
  busy,
}: {
  onSpace?: () => void;
  onUpload: () => void;
  onLink: () => void;
  uploadLabel?: string;
  busy?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="group h-10 gap-2 rounded-[10px] px-4" disabled={busy}>
          <AnimatedIcon icon={PlusIcon} motion="spin" size={16} weight="bold" />
          New
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {onSpace ? (
          <>
            <DropdownMenuItem className="group" onSelect={onSpace}>
              <AnimatedIcon icon={FolderSimplePlusIcon} motion="pop" size={16} /> New space
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem className="group" onSelect={onUpload}>
          <AnimatedIcon icon={UploadSimpleIcon} motion="lift" size={16} /> {uploadLabel}
        </DropdownMenuItem>
        <DropdownMenuItem className="group" onSelect={onLink}>
          <AnimatedIcon icon={GlobeIcon} motion="spin" size={16} /> Save a web page
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
