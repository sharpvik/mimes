"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Re-renders the current route every few seconds while something runs in the background. */
export function AutoRefresh({ everyMs = 4000 }: { everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), everyMs);
    return () => clearInterval(t);
  }, [router, everyMs]);
  return null;
}
