"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Old dashboard addresses (/app/settings, /app/spaces) now live elsewhere. Static export has no
 * server redirects, so the page forwards in the browser, keeping what the query asked for.
 */
export function Forward({ to }: { to: (params: URLSearchParams) => string }) {
  const params = useSearchParams();
  const router = useRouter();
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    router.replace(to(new URLSearchParams(params)));
  }, [params, router, to]);
  return (
    <div className="p-8" role="status" aria-busy="true" aria-label="Opening">
      <Skeleton className="h-8 w-48" />
    </div>
  );
}
