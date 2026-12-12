"use client";

import { ACCEPTED_FILE_TYPES, UPLOAD_LIMITS } from "@viq/shared";
import { useCallback, useEffect, useRef, useState } from "react";

export const ACCEPT_ATTR = Object.values(ACCEPTED_FILE_TYPES)
  .flatMap((t) => t.extensions)
  .join(",");

const EXTENSIONS = new Set<string>(
  Object.values(ACCEPTED_FILE_TYPES).flatMap((t) => [...t.extensions]),
);

/** Quick checks before sending; the server re-checks the real bytes. */
export function precheck(files: File[]) {
  const ok: File[] = [];
  const rejected: { filename: string; reason: string }[] = [];
  for (const f of files) {
    const ext = f.name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
    if (!EXTENSIONS.has(ext))
      rejected.push({
        filename: f.name,
        reason: "Only PDF, Word, text, Markdown and images (PNG, JPEG, WebP).",
      });
    else if (f.size > UPLOAD_LIMITS.maxFileBytes)
      rejected.push({
        filename: f.name,
        reason: `Larger than ${UPLOAD_LIMITS.maxFileBytes / 1024 / 1024} MB.`,
      });
    else if (f.size === 0) rejected.push({ filename: f.name, reason: "The file is empty." });
    else ok.push(f);
  }
  return { ok, rejected };
}

/** Whole-window drag and drop plus a hidden file input. */
export function useFilePicker(onFiles: (files: File[]) => void, { multiple = true } = {}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  useEffect(() => {
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth.current++;
      setDragging(true);
    };
    const leave = () => {
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setDragging(false);
    };
    const over = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    // Capture phase: runs even when a drop target (a space's folder) stops the event, so the
    // overlay always goes away.
    const reset = () => {
      depth.current = 0;
      setDragging(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length) onFiles(multiple ? files : files.slice(0, 1));
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", reset, true);
    window.addEventListener("dragend", reset);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", reset, true);
      window.removeEventListener("dragend", reset);
      window.removeEventListener("drop", drop);
    };
  }, [onFiles, multiple]);

  const open = useCallback(() => inputRef.current?.click(), []);
  const input = (
    <input
      ref={inputRef}
      type="file"
      hidden
      multiple={multiple}
      accept={ACCEPT_ATTR}
      onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        if (files.length) onFiles(files);
      }}
    />
  );
  return { open, input, dragging };
}
