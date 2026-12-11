"use client";

import type { DocumentSummary } from "@viq/shared";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { useUploadDocuments, useUploadVersion } from "@/hooks/use-documents";
import type { UploadState } from "./upload-progress";
import { ACCEPT_ATTR, precheck } from "./use-file-picker";

/** Shared upload logic for new documents and new versions, with toasts for every outcome. */
export function useUploads(spaceId?: string) {
  const [state, setState] = useState<UploadState | null>(null);
  const upload = useUploadDocuments();
  const uploadVersion = useUploadVersion();
  const versionInput = useRef<HTMLInputElement>(null);
  const versionTarget = useRef<Pick<DocumentSummary, "id" | "title"> | null>(null);

  const uploadFiles = useCallback(
    (files: File[]) => {
      const { ok, rejected } = precheck(files);
      for (const r of rejected) toast.error(`${r.filename}: ${r.reason}`);
      if (!ok.length) return;
      const label = ok.length === 1 ? `Uploading ${ok[0]?.name}` : `Uploading ${ok.length} files`;
      setState({ label, progress: 0 });
      upload.mutate(
        { files: ok, spaceId, onProgress: (progress) => setState({ label, progress }) },
        {
          onSuccess: (res) => {
            for (const r of res.rejected) toast.error(`${r.filename}: ${r.reason}`);
            if (res.accepted.length) {
              toast.success(
                res.accepted.length === 1
                  ? "Uploaded. We're reading it now."
                  : `${res.accepted.length} documents uploaded. We're reading them now.`,
              );
            }
          },
          onError: (error) => toast.error(error.message),
          onSettled: () => setState(null),
        },
      );
    },
    [upload, spaceId],
  );

  const chooseVersionFor = useCallback((doc: Pick<DocumentSummary, "id" | "title">) => {
    versionTarget.current = doc;
    versionInput.current?.click();
  }, []);

  const versionPicker = (
    <input
      ref={versionInput}
      type="file"
      hidden
      accept={ACCEPT_ATTR}
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        const target = versionTarget.current;
        if (!file || !target) return;
        const { ok, rejected } = precheck([file]);
        for (const r of rejected) toast.error(`${r.filename}: ${r.reason}`);
        const chosen = ok[0];
        if (!chosen) return;
        const label = `New version of ${target.title}`;
        setState({ label, progress: 0 });
        uploadVersion.mutate(
          {
            documentId: target.id,
            file: chosen,
            onProgress: (progress) => setState({ label, progress }),
          },
          {
            onSuccess: (res) =>
              toast.success(
                `Version ${res.versionNo} uploaded. It will be used for answers once it's ready.`,
              ),
            onError: (error) => toast.error(error.message),
            onSettled: () => setState(null),
          },
        );
      }}
    />
  );

  return { state, uploadFiles, chooseVersionFor, versionPicker, busy: state !== null };
}
