"use client";

import {
  ChartBarIcon,
  GraduationCapIcon,
  type Icon,
  ListBulletsIcon,
  NotebookIcon,
  SparkleIcon,
} from "@phosphor-icons/react";
import {
  LANGUAGES,
  type LanguageCode,
  NOTE_KIND_INFO,
  NOTE_KINDS,
  type NoteKind,
} from "@viq/shared";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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

function CreateNotesDialog({
  documentId,
  open,
  onOpenChange,
}: {
  documentId: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const settings = useSettings();
  const create = useCreateNote();
  const router = useRouter();
  const [kind, setKind] = useState<NoteKind>("notes");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const preferred = settings.data?.settings.language;
  useEffect(() => {
    if (open && preferred) setLanguage(preferred);
  }, [open, preferred]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Create notes</DialogTitle>
          <DialogDescription className="text-base">
            Written from this document only, with page numbers so you can check them.
          </DialogDescription>
        </DialogHeader>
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
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={create.isPending}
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The Notes section on a document's page: what exists, and a way to make more. */
export function DocumentNotes({ documentId, ready }: { documentId: string; ready: boolean }) {
  const notes = useNotes(documentId);
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-6 pb-4">
        <div>
          <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Notes
          </h3>
          <p className="mt-1 text-muted-foreground">
            Short notes, a summary, a study guide or a visual summary, as PDF or Word.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} disabled={!ready}>
          <NotebookIcon /> Create notes
        </Button>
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
      ) : (
        <p className="px-6 pb-6 text-muted-foreground">
          {ready ? "None yet." : "Available once the document is ready."}
        </p>
      )}
      <CreateNotesDialog documentId={documentId} open={open} onOpenChange={setOpen} />
    </section>
  );
}
