"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type DocumentDetail,
  type DocumentSummary,
  PROCESSING_STATUSES,
  type UploadResult,
} from "@viq/shared";
import { api, uploadWithProgress } from "@/lib/api";

export const documentKeys = {
  all: ["documents"] as const,
  detail: (id: string) => ["documents", id] as const,
};

const isProcessing = (d: Pick<DocumentSummary, "latest">) =>
  PROCESSING_STATUSES.includes(d.latest.status);

/** The library. Polls every 1.5s while anything is processing, then stops. */
export function useDocuments() {
  return useQuery({
    queryKey: documentKeys.all,
    queryFn: () => api<{ documents: DocumentSummary[] }>("/api/documents").then((r) => r.documents),
    refetchInterval: (q) => (q.state.data?.some(isProcessing) ? 1500 : false),
  });
}

export function useDocument(id: string) {
  return useQuery({
    queryKey: documentKeys.detail(id),
    queryFn: () => api<DocumentDetail>(`/api/documents/${id}`),
    enabled: Boolean(id),
    refetchInterval: (q) => (q.state.data && isProcessing(q.state.data) ? 1500 : false),
  });
}

export function useUploadDocuments() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      files,
      onProgress,
      spaceId,
    }: {
      files: File[];
      onProgress: (f: number) => void;
      /** Also add the uploaded documents to this space. */
      spaceId?: string;
    }) => {
      const form = new FormData();
      for (const f of files) form.append("files", f, f.name);
      const url = spaceId ? `/api/documents?spaceId=${spaceId}` : "/api/documents";
      return uploadWithProgress<UploadResult>(url, form, onProgress);
    },
    onSettled: (_d, _e, vars) => {
      void qc.invalidateQueries({ queryKey: documentKeys.all });
      void qc.invalidateQueries({ queryKey: ["storage"] });
      if (vars.spaceId) void qc.invalidateQueries({ queryKey: ["spaces"] });
    },
  });
}

export function useUploadVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      documentId,
      file,
      onProgress,
    }: {
      documentId: string;
      file: File;
      onProgress: (f: number) => void;
    }) => {
      const form = new FormData();
      form.append("file", file, file.name);
      return uploadWithProgress<{ versionNo: number }>(
        `/api/documents/${documentId}/versions`,
        form,
        onProgress,
      );
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: documentKeys.all });
      void qc.invalidateQueries({ queryKey: ["storage"] });
    },
  });
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/api/documents/${id}`, { method: "DELETE" }),
    onSuccess: (_d, id) => {
      qc.setQueryData<DocumentSummary[]>(documentKeys.all, (old) =>
        old?.filter((d) => d.id !== id),
      );
      qc.removeQueries({ queryKey: documentKeys.detail(id) });
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: documentKeys.all });
      void qc.invalidateQueries({ queryKey: ["storage"] });
      // Notes and chat answers built from it are gone or wiped too.
      void qc.invalidateQueries({ queryKey: ["notes"] });
      void qc.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useRenameDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      api<void>(`/api/documents/${id}`, { method: "PATCH", body: JSON.stringify({ title }) }),
    onSettled: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

/** Star or unstar a document. The star shows at once; a failure puts it back. */
export function useStarDocument() {
  const qc = useQueryClient();
  const patch = (id: string, starred: boolean) =>
    qc.setQueryData<DocumentSummary[]>(documentKeys.all, (old) =>
      old?.map((d) => (d.id === id ? { ...d, starred } : d)),
    );
  return useMutation({
    mutationFn: ({ id, starred }: { id: string; starred: boolean }) =>
      api<void>(`/api/documents/${id}`, { method: "PATCH", body: JSON.stringify({ starred }) }),
    onMutate: async ({ id, starred }) => {
      await qc.cancelQueries({ queryKey: documentKeys.all, exact: true });
      patch(id, starred);
    },
    onError: (_e, { id, starred }) => patch(id, !starred),
    onSettled: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

/**
 * Move files into a space and out of any other, or back to the library (spaceId null). Like a
 * folder: a file lives in one place. The card moves at once; a failure puts it back.
 */
export function useMoveDocuments() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { documentIds: string[]; spaceId: string | null }) =>
      api<void>("/api/documents/move", { method: "POST", body: JSON.stringify(input) }),
    onMutate: async ({ documentIds, spaceId }) => {
      await qc.cancelQueries({ queryKey: documentKeys.all, exact: true });
      const before = qc.getQueryData<DocumentSummary[]>(documentKeys.all);
      qc.setQueryData<DocumentSummary[]>(documentKeys.all, (old) =>
        old?.map((d) =>
          documentIds.includes(d.id) ? { ...d, spaceIds: spaceId ? [spaceId] : [] } : d,
        ),
      );
      return { before };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(documentKeys.all, ctx.before);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: documentKeys.all });
      void qc.invalidateQueries({ queryKey: ["spaces"] });
    },
  });
}

export function useRetryVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ documentId, versionId }: { documentId: string; versionId: string }) =>
      api<void>(`/api/documents/${documentId}/versions/${versionId}/retry`, { method: "POST" }),
    onSettled: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export async function openOriginal(documentId: string, versionId: string, page?: number | null) {
  // Open the tab synchronously (popup blockers), then point it at the signed URL.
  const tab = window.open("about:blank", "_blank");
  try {
    const { url } = await api<{ url: string }>(
      `/api/documents/${documentId}/versions/${versionId}/file`,
    );
    if (tab) {
      tab.opener = null;
      tab.location.href = page ? `${url}#page=${page}` : url;
    }
  } catch (error) {
    tab?.close();
    throw error;
  }
}
