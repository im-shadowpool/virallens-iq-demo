"use client";

import { CaretUpDownIcon, CheckIcon, FilesIcon } from "@phosphor-icons/react";
import type { ConversationScope, DocumentSummary } from "@viq/shared";
import { useState } from "react";
import { DocIcon } from "@/components/library/file-icon";
import { AnimatedIcon } from "@/components/site/animated-icon";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export function scopeLabel(scope: ConversationScope, docs: DocumentSummary[] | undefined) {
  if (scope.type === "all") return "All documents";
  if (scope.documentIds.length === 1) {
    return docs?.find((d) => d.id === scope.documentIds[0])?.title ?? "1 document";
  }
  return `${scope.documentIds.length} documents`;
}

/** Choose what a new chat searches: everything, or specific documents. */
export function ScopePicker({
  scope,
  onChange,
  documents,
}: {
  scope: ConversationScope;
  onChange: (s: ConversationScope) => void;
  documents: DocumentSummary[];
}) {
  const [open, setOpen] = useState(false);
  const ready = documents.filter((d) => d.current);
  const selected = scope.type === "documents" ? new Set(scope.documentIds) : new Set<string>();

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next.size ? { type: "documents", documentIds: [...next] } : { type: "all" });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="group max-w-full justify-between gap-2 rounded-full text-muted-foreground"
          aria-label={`Search: ${scopeLabel(scope, documents)}. Choose which documents to search`}
        >
          <AnimatedIcon icon={FilesIcon} motion="pop" size={16} />
          <span className="truncate">{scopeLabel(scope, documents)}</span>
          <CaretUpDownIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <Command>
          <CommandInput placeholder="Find a document" />
          <CommandList>
            <CommandEmpty>No matching documents.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                onSelect={() => {
                  onChange({ type: "all" });
                  setOpen(false);
                }}
                className="gap-2.5"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                  <FilesIcon className="size-3.5" />
                </span>
                <span className="flex-1">All documents</span>
                <CheckIcon
                  className={cn("text-primary", scope.type === "all" ? "opacity-100" : "opacity-0")}
                />
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Only these">
              {ready.map((d) => (
                <CommandItem
                  key={d.id}
                  value={`${d.title} ${d.id}`}
                  onSelect={() => toggle(d.id)}
                  className="gap-2.5"
                >
                  <DocIcon doc={d} size="xs" />
                  <span className="min-w-0 flex-1 truncate">{d.title}</span>
                  <CheckIcon
                    className={cn(
                      "text-primary transition-opacity",
                      selected.has(d.id) ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
