import { useCallback } from "react";
import { useRouter, type Href } from "expo-router";

/**
 * Pops the stack, or replaces with `fallback` when there is nothing to pop.
 * Plain `router.back()` is a no-op when a screen was opened from a deep
 * link, or on web after a refresh, which leaves Back/Cancel buttons dead.
 */
export function useGoBack(fallback: Href = "/") {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(fallback);
    }
  }, [router, fallback]);
}
