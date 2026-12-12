"use client";

import type { DocumentSummary } from "@viq/shared";
import { useState } from "react";
import { toast } from "sonner";
import { DocIcon } from "@/components/library/file-icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { useMoveDocuments } from "@/hooks/use-documents";
import { useSpaces } from "@/hooks/use-spaces";

/** Pick files already in the library to move into a space. */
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
  const move = useMoveDocuments();
  const spaces = useSpaces();
  const available = library.filter((d) => !inSpace.includes(d.id));
  const placeOf = (d: DocumentSummary) =>
    spaces.data?.find((s) => d.spaceIds.includes(s.id))?.name ?? null;

  return (
    <Modal
      open={open}
      onOpenChange={(o) => {
        if (o) setPicked(new Set());
        onOpenChange(o);
      }}
    >
      <ModalHeader
        title="Move files here"
        description="Files live in one place, like folders. Picking one from another space moves it out of there."
      />
      <ModalBody>
        {available.length ? (
          <ul className="-mx-2 space-y-1 px-2 py-1">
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
                    <DocIcon doc={d} size="sm" />
                    <span className="min-w-0 flex-1 truncate">{d.title}</span>
                    {placeOf(d) ? (
                      <span className="max-w-[40%] shrink-0 truncate text-sm text-muted-foreground">
                        in {placeOf(d)}
                      </span>
                    ) : null}
                  </label>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-6 text-center text-muted-foreground">
            Every file in your library is already in this space.
          </p>
        )}
      </ModalBody>
      <ModalFooter className="pt-4">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          disabled={!picked.size || move.isPending}
          onClick={() =>
            move.mutate(
              { documentIds: [...picked], spaceId },
              {
                onSuccess: () => onOpenChange(false),
                onError: (error) => toast.error(error.message),
              },
            )
          }
        >
          {picked.size > 1 ? `Move ${picked.size} files here` : "Move here"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
