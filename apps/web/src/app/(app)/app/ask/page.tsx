import { ChatsCircleIcon } from "@phosphor-icons/react/ssr";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export default function AskPage() {
  return (
    <div className="mx-auto w-full max-w-5xl p-6">
      <Empty className="mt-10 border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ChatsCircleIcon />
          </EmptyMedia>
          <EmptyTitle>Add a document first</EmptyTitle>
          <EmptyDescription>
            Questions are answered only from documents in your library.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
}
