"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateNoteInput, NoteDetail, NoteSummary } from "@viq/shared";
import { ApiError, api } from "@/lib/api";
import { publicEnv } from "@/lib/public-env";

export const noteKeys = {
  all: ["notes"] as const,
  list: (documentId?: string) => ["notes", "list", documentId ?? "all"] as const,
  detail: (id: string) => ["notes", "detail", id] as const,
};

const generating = (notes: NoteSummary[] | undefined) =>
  notes?.some((n) => n.status === "generating") ?? false;

/** Notes, optionally for one document. Polls every 2s while any are being written. */
export function useNotes(documentId?: string) {
  return useQuery({
    queryKey: noteKeys.list(documentId),
    queryFn: () =>
      api<{ notes: NoteSummary[] }>(
        documentId ? `/api/notes?documentId=${documentId}` : "/api/notes",
      ).then((r) => r.notes),
    refetchInterval: (q) => (generating(q.state.data) ? 2000 : false),
  });
}

export function useNote(id: string | null) {
  return useQuery({
    queryKey: noteKeys.detail(id ?? "none"),
    queryFn: () => api<NoteDetail>(`/api/notes/${id}`),
    enabled: Boolean(id),
    refetchInterval: (q) => (q.state.data?.status === "generating" ? 2000 : false),
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
  });
}

export function useCreateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateNoteInput) =>
      api<NoteDetail>("/api/notes", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: noteKeys.all }),
  });
}

export function useDeleteNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/api/notes/${id}`, { method: "DELETE" }),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: noteKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: noteKeys.all });
    },
  });
}

/** Downloads the Word version (the API sends it with our session cookie). */
export async function downloadDocx(id: string, title: string) {
  let res: Response;
  try {
    res = await fetch(`${publicEnv.apiUrl}/api/notes/${id}/docx`, { credentials: "include" });
  } catch {
    throw new ApiError(0, "offline", "We couldn't reach the server. Check your connection.");
  }
  if (!res.ok) throw new ApiError(res.status, "download", "The Word file couldn't be made.");
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = `${
    title
      .replace(/[\\/:*?"<>|]+/g, " ")
      .trim()
      .slice(0, 80) || "notes"
  }.docx`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
