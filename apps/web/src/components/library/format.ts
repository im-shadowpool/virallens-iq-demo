import type { VersionStatus, VersionSummary } from "@viq/shared";

export const STAGE_LABEL: Record<VersionStatus, string> = {
  queued: "Waiting to start",
  parsing: "Reading the file",
  chunking: "Splitting into passages",
  embedding: "Indexing for search",
  briefing: "Writing the brief",
  ready: "Ready",
  failed: "Failed",
};

/** One 0–100 number across all stages, so the bar only ever moves forward. */
export function overallProgress(v: Pick<VersionSummary, "status" | "progress">) {
  switch (v.status) {
    case "queued":
      return 3;
    case "parsing":
      return 10;
    case "chunking":
      return 25;
    case "embedding":
      return 30 + Math.round(v.progress * 0.55);
    case "briefing":
      return 90;
    default:
      return 100;
  }
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${Number((n / 1024 ** 3).toFixed(1))} GB`;
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function timeAgo(iso: string) {
  const s = (new Date(iso).getTime() - Date.now()) / 1000;
  const abs = Math.abs(s);
  if (abs < 45) return "just now";
  if (abs < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(s / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(s / 86400), "day");
  return new Date(iso).toLocaleDateString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
