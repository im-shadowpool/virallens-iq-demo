import { Skeleton } from "@/components/ui/skeleton";

/** Loading state shaped like the form it stands in for: heading, two fields, a button. */
export function AuthSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-9 w-3/4 rounded-[10px]" />
      <Skeleton className="mt-3 h-5 w-full rounded-[8px]" />
      <Skeleton className="mt-8 h-12 w-full rounded-[10px]" />
      <Skeleton className="mt-6 h-4 w-16 rounded-[6px]" />
      <Skeleton className="mt-2 h-12 w-full rounded-[10px]" />
      <Skeleton className="mt-5 h-4 w-20 rounded-[6px]" />
      <Skeleton className="mt-2 h-12 w-full rounded-[10px]" />
      <Skeleton className="mt-6 h-12 w-full rounded-[10px]" />
    </div>
  );
}
