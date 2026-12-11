"use client";

import { GlobeIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { useAddLink } from "@/hooks/use-spaces";

/** Save a public web page (or a linked PDF) as a document, optionally into a space. */
export function AddLinkDialog({
  open,
  onOpenChange,
  spaceId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spaceId?: string;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const add = useAddLink();

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) {
          setUrl("");
          setError(null);
        }
        if (!add.isPending) onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const value = url.trim();
            if (!/^https?:\/\/\S+\.\S+/.test(value)) {
              setError("Enter a full web address, like https://example.com/page.");
              return;
            }
            setError(null);
            add.mutate(
              { url: value, spaceId },
              {
                onSuccess: (res) => {
                  toast.success(`Saved "${res.title}". We're reading it now.`);
                  onOpenChange(false);
                },
                onError: (err) => setError(err.message),
              },
            );
          }}
        >
          <DialogHeader>
            <DialogTitle>Add a web link</DialogTitle>
            <DialogDescription>
              We save a copy of the page's text, so answers keep working even if the page changes.
              Pages behind a sign-in can't be saved.
            </DialogDescription>
          </DialogHeader>
          <Field className="my-5" data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="link-url">Page address</FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <GlobeIcon />
              </InputGroupAddon>
              <InputGroupInput
                id="link-url"
                type="url"
                inputMode="url"
                value={url}
                placeholder="https://"
                aria-invalid={Boolean(error)}
                onChange={(e) => setUrl(e.target.value)}
                autoFocus
              />
            </InputGroup>
            {error ? (
              <FieldError>{error}</FieldError>
            ) : (
              <FieldDescription>Web pages, PDFs and text files, up to 10 MB.</FieldDescription>
            )}
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={add.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={add.isPending || !url.trim()}>
              {add.isPending ? <Spinner /> : null}
              {add.isPending ? "Saving" : "Save page"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
