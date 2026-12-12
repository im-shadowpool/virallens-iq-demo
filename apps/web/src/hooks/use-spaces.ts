"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateSpaceInput, SpaceDetail, SpaceSuggestions, SpaceSummary } from "@viq/shared";
import { api } from "@/lib/api";
import { documentKeys } from "./use-documents";

export const spaceKeys = {
  all: ["spaces"] as const,
  list: ["spaces", "list"] as const,
  detail: (id: string) => ["spaces", "detail", id] as const,
  suggestions: (id: string) => ["spaces", "suggestions", id] as const,
};

export function useSpaces() {
  return useQuery({
    queryKey: spaceKeys.list,
    queryFn: () => api<{ spaces: SpaceSummary[] }>("/api/spaces").then((r) => r.spaces),
  });
}

export function useSpace(id: string | null) {
  return useQuery({
    queryKey: spaceKeys.detail(id ?? "none"),
    queryFn: () => api<SpaceDetail>(`/api/spaces/${id}`),
    enabled: Boolean(id),
  });
}

/** Starter questions; asks again every few seconds while the space's documents are processing. */
export function useSpaceSuggestions(id: string | null, documentCount: number) {
  return useQuery({
    queryKey: [...spaceKeys.suggestions(id ?? "none"), documentCount],
    queryFn: () => api<SpaceSuggestions>(`/api/spaces/${id}/suggestions`),
    enabled: Boolean(id) && documentCount > 0,
    staleTime: 30_000,
    refetchInterval: (q) => (q.state.data?.pending ? 4000 : false),
  });
}

export function useCreateSpace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSpaceInput) =>
      api<SpaceSummary>("/api/spaces", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: spaceKeys.all }),
  });
}

export function useUpdateSpace(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name?: string; instructions?: string }) =>
      api<void>(`/api/spaces/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: spaceKeys.all }),
  });
}

export function useDeleteSpace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/api/spaces/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: spaceKeys.all });
      void qc.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useSpaceDocuments(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (change: { add?: string[]; remove?: string[] }) =>
      api<void>(`/api/spaces/${id}/documents`, { method: "POST", body: JSON.stringify(change) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: spaceKeys.all }),
  });
}

/** Add or remove documents in any space (dropping a file on a folder, the ⋯ menu). */
export function useSpaceMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ spaceId, ...change }: { spaceId: string; add?: string[]; remove?: string[] }) =>
      api<void>(`/api/spaces/${spaceId}/documents`, {
        method: "POST",
        body: JSON.stringify(change),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: spaceKeys.all }),
  });
}

/** Save a web page as a document (optionally straight into a space). */
export function useAddLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { url: string; spaceId?: string }) =>
      api<{ documentId: string; title: string }>("/api/documents/links", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: (_d, vars) => {
      void qc.invalidateQueries({ queryKey: documentKeys.all });
      if (vars.spaceId) void qc.invalidateQueries({ queryKey: spaceKeys.all });
    },
  });
}
