"use client";

import {
  ChartBarIcon,
  GraduationCapIcon,
  type Icon,
  ListBulletsIcon,
  NotebookIcon,
  PlusIcon,
  SparkleIcon,
} from "@phosphor-icons/react";
import {
  type DocumentSummary,
  LANGUAGES,
  type LanguageCode,
  NOTE_KIND_INFO,
  NOTE_KINDS,
  type NoteKind,
} from "@viq/shared";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DocIcon } from "@/components/library/file-icon";
import { Button } from "@/components/ui/button";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useSettings } from "@/hooks/use-account";
import { useCreateNote, useNotes } from "@/hooks/use-notes";
import { cn } from "@/lib/utils";
import { NoteRow } from "./notes-view";

const KIND_ICON: Record<NoteKind, Icon> = {
  notes: ListBulletsIcon,
  summary: SparkleIcon,
  study: GraduationCapIcon,
  visual: ChartBarIcon,
};

/**
 * Pick a kind of notes and a language, then write them. From a document page the file is known;
 * from a space, pick which file (`documents`).
 */
export function CreateNotesDialog({
  documentId: fixedId,
  documents,
  initialKind = "notes",
  open,
  onOpenChange,
}: {
  documentId?: string;
  documents?: DocumentSummary[];
  initialKind?: NoteKind;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const settings = useSettings();
  const create = useCreateNote();
  const router = useRouter();
  const [kind, setKind] = useState<NoteKind>(initialKind);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [picked, setPicked] = useState<string>("");
  const preferred = settings.data?.settings.language;
  const ready = (documents ?? []).filter((d) => d.current);
  const documentId = fixedId ?? picked;
  useEffect(() => {
    if (!open) return;
    setKind(initialKind);
    if (preferred) setLanguage(preferred);
  }, [open, preferred, initialKind]);
  useEffect(() => {
    if (open && !fixedId && !picked && ready[0]) setPicked(ready[0].id);
  }, [open, fixedId, picked, ready]);

  return (
    <Modal open={open} onOpenChange={onOpenChange} size="lg">
      <ModalHeader
        icon={<NotebookIcon weight="duotone" className="size-5" />}
        title="Create notes"
        description="Written from one document only, with page numbers so you can check them."
      />
      <ModalBody className="space-y-5 py-3">
        {fixedId ? null : (
          <div className="grid gap-1.5">
            <label htmlFor="note-document" className="font-medium">
              From file
            </label>
            {ready.length ? (
              <Select value={picked} onValueChange={setPicked}>
                <SelectTrigger id="note-document" className="w-full">
                  <SelectValue placeholder="Pick a file" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {ready.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      <DocIcon doc={d} size="xs" />
                      <span className="truncate">{d.title}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-muted-foreground">
                No file here is ready yet. Notes can be made once one has been read.
              </p>
            )}
          </div>
        )}
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">Kind of notes</legend>
          {NOTE_KINDS.map((k) => {
            const KIcon = KIND_ICON[k];
            const on = kind === k;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={on}
                onClick={() => setKind(k)}
                className={cn(
                  "flex gap-3 rounded-xl border p-3.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-ring",
                  on && "border-primary bg-primary-soft/40 hover:bg-primary-soft/40",
                )}
              >
                <KIcon
                  weight={on ? "fill" : "duotone"}
                  className="mt-0.5 size-5 shrink-0 text-primary"
                />
                <span>
                  <span className="block font-medium">{NOTE_KIND_INFO[k].label}</span>
                  <span className="block text-sm text-muted-foreground">
                    {NOTE_KIND_INFO[k].description}
                  </span>
                </span>
              </button>
            );
          })}
        </fieldset>
        <div className="grid gap-1.5">
          <label htmlFor="note-language" className="font-medium">
            Language
          </label>
          <Select value={language} onValueChange={(v) => setLanguage(v as LanguageCode)}>
            <SelectTrigger id="note-language" className="w-full sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l.code} value={l.code}>
                  <span lang={l.code}>{l.native}</span>
                  {l.code !== "en" ? (
                    <span className="text-muted-foreground">· {l.name}</span>
                  ) : null}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-sm text-muted-foreground">
            Notes in another language work like a translated summary of the document.
          </span>
        </div>
      </ModalBody>
      <ModalFooter className="pt-4">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          disabled={create.isPending || !documentId}
          onClick={() =>
            create.mutate(
              { documentId, kind, language },
              {
                onSuccess: (n) => {
                  onOpenChange(false);
                  router.push(`/app/notes?id=${n.id}`);
                },
                onError: (e) => toast.error(e.message),
              },
            )
          }
        >
          {create.isPending ? <Spinner /> : <NotebookIcon />} Create
        </Button>
      </ModalFooter>
    </Modal>
  );
}

/**
 * The Notes section on a document's page: the notes made from it, and one click to make more.
 * With none yet, the four kinds are laid out as choices so it's obvious what you can create.
 */
export function DocumentNotes({ documentId, ready }: { documentId: string; ready: boolean }) {
  const notes = useNotes(documentId);
  const [creating, setCreating] = useState<NoteKind | null>(null);
  return (
    <section id="notes" className="scroll-mt-6 rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-6 pb-4">
        <div>
          <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Notes
          </h3>
          <p className="mt-1 text-muted-foreground">
            Short notes, a summary, a study guide or a visual summary. Download as PDF or Word.
          </p>
        </div>
        {notes.data?.length ? (
          <Button onClick={() => setCreating("notes")} disabled={!ready}>
            <NotebookIcon /> Create notes
          </Button>
        ) : null}
      </div>
      {notes.isPending ? (
        <div className="px-6 pb-6">
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : notes.error ? (
        <p className="px-6 pb-6 text-destructive">Notes didn't load. {notes.error.message}</p>
      ) : notes.data.length ? (
        <ul className="divide-y border-t">
          {notes.data.map((n) => (
            <NoteRow key={n.id} note={n} />
          ))}
        </ul>
      ) : ready ? (
        <ul className="grid gap-2 px-6 pb-6 sm:grid-cols-2">
          {NOTE_KINDS.map((k, i) => {
            const KIcon = KIND_ICON[k];
            return (
              <li key={k} className="rise" style={{ "--i": i } as React.CSSProperties}>
                <button
                  type="button"
                  onClick={() => setCreating(k)}
                  className="group flex h-full w-full gap-3 rounded-xl border p-3.5 text-left transition-[border-color,background-color] hover:border-primary/40 hover:bg-primary-soft/40 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                    <KIcon weight="duotone" className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-medium">
                      {NOTE_KIND_INFO[k].label}
                      <PlusIcon className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {NOTE_KIND_INFO[k].description}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-6 pb-6 text-muted-foreground">
          You can create notes once the document has been read.
        </p>
      )}
      <CreateNotesDialog
        documentId={documentId}
        initialKind={creating ?? "notes"}
        open={creating !== null}
        onOpenChange={(o) => !o && setCreating(null)}
      />
    </section>
  );
}
