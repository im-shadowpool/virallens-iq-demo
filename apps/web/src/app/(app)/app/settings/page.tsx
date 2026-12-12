"use client";

import { Forward } from "@/components/app/redirect";

/** Settings is a popup now: open it over the library, on the tab the link asked for. */
export default function SettingsPage() {
  return <Forward to={(p) => `/app?settings=${p.get("tab") ?? "general"}`} />;
}
