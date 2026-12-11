import { FilesIcon, UploadSimpleIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export default function LibraryPage() {
  return (
    <div className="mx-auto w-full max-w-5xl p-6">
      <Empty className="mt-10 border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FilesIcon />
          </EmptyMedia>
          <EmptyTitle>Your library is empty</EmptyTitle>
          <EmptyDescription>
            Upload a PDF, Word file or text document. We'll read it, summarise it, and make it ready
            for questions.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button disabled>
            <UploadSimpleIcon /> Upload documents
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  );
}
