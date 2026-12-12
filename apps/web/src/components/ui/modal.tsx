"use client";

import { XIcon } from "@phosphor-icons/react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/**
 * The dashboard's one popup. Three parts, always in this order: a header (title, optional line
 * of description, the close button inside it), a body that scrolls on its own, and a footer
 * for actions. It eases in from slightly below and settles; closing is quicker than opening.
 * Every dialog in the app is built from these pieces so they all look and move the same.
 */

const SIZES = {
  sm: "sm:max-w-md",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
} as const;

export function Modal({
  open,
  onOpenChange,
  size = "md",
  className,
  children,
  dismissible = true,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  size?: keyof typeof SIZES;
  className?: string;
  children: React.ReactNode;
  /** False while something is saving: Escape and outside clicks do nothing. */
  dismissible?: boolean;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => (dismissible || o) && onOpenChange(o)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="modal-overlay fixed inset-0 z-50 bg-foreground/15 backdrop-blur-[2px] dark:bg-black/45" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            "modal-panel fixed top-1/2 left-1/2 z-50 flex max-h-[min(88dvh,46rem)] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[18px] border bg-popover text-popover-foreground shadow-[var(--shadow-lift)] outline-none",
            SIZES[size],
            className,
          )}
        >
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function ModalHeader({
  title,
  description,
  icon,
  className,
  hideClose = false,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  hideClose?: boolean;
}) {
  return (
    <header className={cn("flex shrink-0 items-start gap-3 px-5 pt-5 pb-3 sm:px-6", className)}>
      {icon ? (
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[10px] bg-primary-soft text-primary">
          {icon}
        </span>
      ) : null}
      <div className="min-w-0 flex-1 pt-1">
        <DialogPrimitive.Title className="text-lg leading-snug font-semibold tracking-tight text-balance">
          {title}
        </DialogPrimitive.Title>
        {description ? (
          <DialogPrimitive.Description className="mt-1 text-muted-foreground">
            {description}
          </DialogPrimitive.Description>
        ) : null}
      </div>
      {hideClose ? null : <ModalClose className="-mt-0.5 -mr-1.5" />}
    </header>
  );
}

export function ModalClose({ className }: { className?: string }) {
  return (
    <DialogPrimitive.Close asChild>
      <Button
        variant="ghost"
        size="icon-sm"
        className={cn("shrink-0 rounded-full text-muted-foreground", className)}
      >
        <XIcon />
        <span className="sr-only">Close</span>
      </Button>
    </DialogPrimitive.Close>
  );
}

/** For popups whose layout has no visible title (settings): keeps the dialog named for screen readers. */
export function ModalTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <DialogPrimitive.Title className={className}>{children}</DialogPrimitive.Title>;
}

export function ModalBody({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn("scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-2 sm:px-6", className)}
    >
      {children}
    </div>
  );
}

export function ModalFooter({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <footer
      className={cn(
        "flex shrink-0 flex-col-reverse gap-2 px-5 pt-3 pb-5 sm:flex-row sm:justify-end sm:px-6",
        className,
      )}
    >
      {children}
    </footer>
  );
}

/** "Are you sure?" built from the same parts. The confirm button shows a spinner while busy. */
export function ConfirmModal({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  busy = false,
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  children?: React.ReactNode;
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} size="sm" dismissible={!busy}>
      <ModalHeader title={title} description={description} />
      {children ? <ModalBody>{children}</ModalBody> : null}
      <ModalFooter className="pt-4">
        <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
          {cancelLabel}
        </Button>
        <Button
          variant={destructive ? "destructive" : "default"}
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? <Spinner /> : null}
          {confirmLabel}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
