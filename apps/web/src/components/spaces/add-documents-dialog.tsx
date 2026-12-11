"use client";

import type { DocumentSummary } from "@viq/shared";
import { useState } from "react";
import { toast } from "sonner";
import { DocIcon } from "@/components/library/file-icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSpaceDocuments } from "@/hooks/use-spaces";

/** Pick documents already in the library to add to a space. */
export function AddDocumentsDialog({
  open,
  onOpenChange,
  spaceId,
  library,
  inSpace,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spaceId: string;
  library: DocumentSummary[];
  inSpace: string[];
}) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const change = useSpaceDocuments(spaceId);
  const available = library.filter((d) => !inSpace.includes(d.id));

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) setPicked(new Set());
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add from your library</DialogTitle>
          <DialogDescription>
            Documents stay in your library; a space only points to them.
          </DialogDescription>
        </DialogHeader>
        {available.length ? (
          <ul className="-mx-2 max-h-80 space-y-1 overflow-y-auto px-2 py-1">
            {available.map((d) => {
              const id = `pick-${d.id}`;
              return (
                <li key={d.id}>
                  <label
                    htmlFor={id}
                    className="flex cursor-pointer items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted has-[button[data-state=checked]]:bg-primary-soft/50"
                  >
                    <Checkbox
                      id={id}
                      checked={picked.has(d.id)}
                      onCheckedChange={(on) => {
                        const next = new Set(picked);
                        if (on) next.add(d.id);
                        else next.delete(d.id);
                        setPicked(next);
                      }}
                    />
                    <DocIcon doc={d} className="size-9 rounded-lg" />
                    <span className="min-w-0 flex-1 truncate">{d.title}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-6 text-center text-muted-foreground">
            Every document in your library is already in this space.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!picked.size || change.isPending}
            onClick={() =>
              change.mutate(
                { add: [...picked] },
                {
                  onSuccess: () => onOpenChange(false),
                  onError: (error) => toast.error(error.message),
                },
              )
            }
          >
            {picked.size > 1 ? `Add ${picked.size} documents` : "Add document"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
