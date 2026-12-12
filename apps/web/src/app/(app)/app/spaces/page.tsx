"use client";

import { Forward } from "@/components/app/redirect";

/** Spaces are folders in the library now. */
export default function SpacesPage() {
  return <Forward to={(p) => (p.get("id") ? `/app?space=${p.get("id")}` : "/app")} />;
}
