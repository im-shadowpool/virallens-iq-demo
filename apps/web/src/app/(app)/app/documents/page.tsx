import type { Metadata } from "next";
import { DocumentView } from "@/components/library/document-view";

export const metadata: Metadata = { title: "Document" };

export default function DocumentPage() {
  return <DocumentView />;
}
