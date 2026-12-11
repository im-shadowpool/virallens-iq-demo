"use client";

import {
  ArrowRightIcon,
  ChatCircleTextIcon,
  CloudArrowUpIcon,
  DotsThreeIcon,
  GlobeIcon,
  PencilSimpleIcon,
  PlusIcon,
  SparkleIcon,
  StackIcon,
  TrashIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { SpaceDetail } from "@viq/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AUTO_ASK_KEY } from "@/components/chat/ask-view";
import { DropOverlay } from "@/components/library/drop-overlay";
import { DocIcon } from "@/components/library/file-icon";
import { timeAgo } from "@/components/library/format";
import { ProcessingStatus } from "@/components/library/processing-status";
import { UploadProgress } from "@/components/library/upload-progress";
import { useFilePicker } from "@/components/library/use-file-picker";
import { useUploads } from "@/components/library/use-uploads";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useDocuments } from "@/hooks/use-documents";
import {
  useDeleteSpace,
  useSpace,
  useSpaceDocuments,
  useSpaceSuggestions,
  useSpaces,
} from "@/hooks/use-spaces";
import { PAGE_WIDTH } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { AddDocumentsDialog } from "./add-documents-dialog";
import { AddLinkDialog } from "./add-link-dialog";
import { SpaceFormDialog } from "./space-form-dialog";

function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
      <p>{message}</p>
      <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function SpacesList() {
  const spaces = useSpaces();
  const [creating, setCreating] = useState(false);
  return (
    <div className={cn(PAGE_WIDTH, "space-y-6 py-4 md:py-8")}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Spaces</h2>
          <p className="mt-1 text-muted-foreground">
            Group documents and web pages with your own instructions, then ask across them.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <PlusIcon /> New space
        </Button>
      </div>

      {spaces.isPending ? (
        <div
          className="grid gap-3 sm:grid-cols-2"
          role="status"
          aria-busy="true"
          aria-label="Loading spaces"
        >
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : spaces.error ? (
        <ErrorBox message={spaces.error.message} onRetry={() => spaces.refetch()} />
      ) : !spaces.data.length ? (
        <Empty className="rounded-2xl border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <StackIcon weight="duotone" />
            </EmptyMedia>
            <EmptyTitle>No spaces yet</EmptyTitle>
            <EmptyDescription>
              Make one for a project, a home move or a policy set: add its documents and links, tell
              it what you care about, and every chat in it stays on topic.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => setCreating(true)}>
              <PlusIcon /> Create your first space
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {spaces.data.map((s) => (
            <li key={s.id}>
              <Link
                href={`/app/spaces?id=${s.id}`}
                className="group flex h-full flex-col rounded-2xl border bg-card p-5 transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-[var(--shadow-soft)] focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                    <StackIcon weight="duotone" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {s.documentCount === 1 ? "1 document" : `${s.documentCount} documents`} ·
                      updated {timeAgo(s.updatedAt)}
                    </span>
                  </span>
                  <ArrowRightIcon className="size-4 text-subtle-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none" />
                </span>
                <span className="mt-3 line-clamp-2 text-muted-foreground">
                  {s.instructions || "No instructions"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <SpaceFormDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
        <div className="ml-auto flex flex-wrap items-center gap-1">{action}</div>
      </div>
      {children}
    </section>
  );
}

function SpaceDetailView({ space }: { space: SpaceDetail }) {
  const router = useRouter();
  const docs = useDocuments();
  const change = useSpaceDocuments(space.id);
  const del = useDeleteSpace();
  const suggestions = useSpaceSuggestions(space.id, space.documentCount);
  const uploads = useUploads(space.id);
  const picker = useFilePicker(uploads.uploadFiles);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [linking, setLinking] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const members = (docs.data ?? []).filter((d) => space.documentIds.includes(d.id));
  const ready = members.filter((d) => d.current);

  const askNow = (question: string) => {
    sessionStorage.setItem(AUTO_ASK_KEY, JSON.stringify({ question, spaceId: space.id }));
    router.push(`/app/ask?space=${space.id}`);
  };

  return (
    <div className={cn(PAGE_WIDTH, "space-y-8 py-4 md:py-8")}>
      {picker.input}
      <DropOverlay show={picker.dragging} />

      <div>
        <Link
          href="/app/spaces"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Spaces
        </Link>
        <div className="mt-1 flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-semibold tracking-tight text-balance">{space.name}</h2>
            <p className="mt-1 text-muted-foreground">
              {space.documentCount === 1 ? "1 document" : `${space.documentCount} documents`} ·{" "}
              {space.conversations.length === 1 ? "1 chat" : `${space.conversations.length} chats`}
            </p>
          </div>
          {ready.length ? (
            <Button asChild>
              <Link href={`/app/ask?space=${space.id}`}>
                <ChatCircleTextIcon /> New chat
              </Link>
            </Button>
          ) : (
            <Button disabled title="Add a document first">
              <ChatCircleTextIcon /> New chat
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Space options">
                <DotsThreeIcon weight="bold" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-60">
              <DropdownMenuItem onSelect={() => setEditing(true)}>
                <PencilSimpleIcon /> Edit name and instructions
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
                <TrashIcon /> Delete space
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <Section
        title="Instructions"
        action={
          <Button variant="ghost" size="sm" className="text-base" onClick={() => setEditing(true)}>
            <PencilSimpleIcon /> Edit
          </Button>
        }
      >
        <div className="rounded-2xl border bg-card p-4">
          {space.instructions ? (
            <p className="whitespace-pre-wrap">{space.instructions}</p>
          ) : (
            <p className="text-muted-foreground">
              No instructions yet. Tell the assistant what you care about here, for example "focus
              on costs and deadlines".
            </p>
          )}
        </div>
      </Section>

      <Section
        title="Documents"
        action={
          <>
            <Button variant="ghost" size="sm" className="text-base" onClick={() => setAdding(true)}>
              <PlusIcon /> From library
            </Button>
            <Button variant="ghost" size="sm" className="text-base" onClick={picker.open}>
              <CloudArrowUpIcon /> Upload
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-base"
              onClick={() => setLinking(true)}
            >
              <GlobeIcon /> Web link
            </Button>
          </>
        }
      >
        <UploadProgress state={uploads.state} />
        {docs.isPending ? (
          <div
            className="grid gap-2 sm:grid-cols-2"
            role="status"
            aria-busy="true"
            aria-label="Loading documents"
          >
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : docs.error ? (
          <ErrorBox message={docs.error.message} onRetry={() => docs.refetch()} />
        ) : !members.length ? (
          <div className="rounded-2xl border border-dashed p-6 text-center">
            <p className="font-medium">No documents in this space yet</p>
            <p className="mt-1 text-muted-foreground">
              Add some from your library, upload files (or drop them here), or save a web page.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {members.map((d) => (
              <li
                key={d.id}
                className="group flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-3"
              >
                <DocIcon doc={d} className="size-9 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/app/documents?id=${d.id}`}
                    className="block truncate font-medium hover:underline"
                  >
                    {d.title}
                  </Link>
                  {d.current ? (
                    <span className="block truncate text-sm text-muted-foreground">
                      {d.sourceUrl
                        ? new URL(d.sourceUrl).hostname.replace(/^www\./, "")
                        : (d.documentType ?? "Ready")}
                    </span>
                  ) : (
                    <ProcessingStatus version={d.latest} />
                  )}
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${d.title} from this space`}
                      disabled={change.isPending}
                      onClick={() =>
                        change.mutate(
                          { remove: [d.id] },
                          { onError: (error) => toast.error(error.message) },
                        )
                      }
                    >
                      <XIcon />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Remove from space (stays in library)</TooltipContent>
                </Tooltip>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {ready.length ? (
        <Section title="Questions to start with">
          {suggestions.isPending ? (
            <ul className="divide-y border-y" aria-busy="true" aria-label="Loading questions">
              {[0, 1, 2].map((i) => (
                <li key={i} className="py-3">
                  <Skeleton className="h-5 w-2/3" />
                </li>
              ))}
            </ul>
          ) : suggestions.error ? (
            <ErrorBox message={suggestions.error.message} onRetry={() => suggestions.refetch()} />
          ) : suggestions.data?.questions.length ? (
            <ul className="divide-y border-y">
              {suggestions.data.questions.map((q) => (
                <li key={q}>
                  <button
                    type="button"
                    onClick={() => askNow(q)}
                    className="group flex w-full min-w-0 items-center gap-3 px-1 py-2.5 text-left transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <SparkleIcon weight="fill" className="size-4 shrink-0 text-primary/70" />
                    <span className="min-w-0 flex-1 truncate">{q}</span>
                    <ArrowRightIcon className="size-4 shrink-0 text-subtle-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Ask anything about the documents above.</p>
          )}
          {suggestions.data?.pending ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Some documents are still being read; these will update when they're ready.
            </p>
          ) : null}
        </Section>
      ) : null}

      <Section title="Chats in this space">
        {space.conversations.length ? (
          <ul className="divide-y rounded-2xl border bg-card">
            {space.conversations.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/app/ask?c=${c.id}`}
                  className="flex min-w-0 items-center gap-3 px-4 py-3 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <ChatCircleTextIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{c.title}</span>
                  <span className="shrink-0 text-sm text-subtle-foreground">
                    {timeAgo(c.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            {ready.length
              ? "No chats yet. Start one, or pick a question above."
              : "Chats appear here once you add documents and ask something."}
          </p>
        )}
      </Section>

      <SpaceFormDialog open={editing} onOpenChange={setEditing} space={space} />
      <AddDocumentsDialog
        open={adding}
        onOpenChange={setAdding}
        spaceId={space.id}
        library={docs.data ?? []}
        inSpace={space.documentIds}
      />
      <AddLinkDialog open={linking} onOpenChange={setLinking} spaceId={space.id} />
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{space.name}"?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              The space and its {space.conversations.length === 1 ? "chat" : "chats"} are erased.
              Its documents stay in your library.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                del.mutate(space.id, {
                  onSuccess: () => {
                    toast.success("Space deleted.");
                    router.push("/app/spaces");
                  },
                  onError: (error) => toast.error(error.message),
                })
              }
            >
              Delete space
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function SpacesView() {
  const id = useSearchParams().get("id");
  const space = useSpace(id);
  if (!id) return <SpacesList />;
  if (space.isPending) {
    return (
      <div
        className={cn(PAGE_WIDTH, "space-y-6 py-4 md:py-8")}
        role="status"
        aria-busy="true"
        aria-label="Loading space"
      >
        <Skeleton className="h-9 w-1/2" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid gap-2 sm:grid-cols-2">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      </div>
    );
  }
  if (space.error) {
    const missing = "status" in space.error && space.error.status === 404;
    return (
      <div className={cn(PAGE_WIDTH, "py-16 text-center")}>
        <WarningCircleIcon weight="duotone" className="mx-auto size-10 text-muted-foreground" />
        <p className="mt-3 text-lg font-medium">
          {missing ? "This space doesn't exist" : space.error.message}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          {!missing ? (
            <Button variant="outline" onClick={() => space.refetch()}>
              Try again
            </Button>
          ) : null}
          <Button asChild>
            <Link href="/app/spaces">All spaces</Link>
          </Button>
        </div>
      </div>
    );
  }
  return <SpaceDetailView space={space.data} />;
}
