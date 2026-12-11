import type { Metadata } from "next";
import { SpacesView } from "@/components/spaces/spaces-view";

export const metadata: Metadata = { title: "Spaces" };

export default function SpacesPage() {
  return <SpacesView />;
}
