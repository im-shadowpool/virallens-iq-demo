"use client";

import { GlobeIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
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
    <Modal
      open={open}
      dismissible={!add.isPending}
      onOpenChange={(o) => {
        if (o) {
          setUrl("");
          setError(null);
        }
        onOpenChange(o);
      }}
    >
      <form
        className="contents"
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
        <ModalHeader
          icon={<GlobeIcon weight="duotone" className="size-5" />}
          title="Save a web page"
          description="We keep a copy of the page's text, so answers keep working even if the page changes. Pages behind a sign-in can't be saved."
        />
        <ModalBody className="py-3">
          <Field data-invalid={error ? true : undefined}>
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
        </ModalBody>
        <ModalFooter className="pt-4">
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
        </ModalFooter>
      </form>
    </Modal>
  );
}
