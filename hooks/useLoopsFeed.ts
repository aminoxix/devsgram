import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";

import { apiFetch, getErrorMessage } from "@/lib/api";
import type { Loop } from "@/types/loop";

export function useLoopsFeed() {
  const [loops, setLoops] = useState<Loop[]>([]);
  const [error, setError] = useState<string | null>(null);
  // False until the first load settles, so "nothing here" isn't shown early.
  const [loaded, setLoaded] = useState(false);

  const loading = useRef(false);

  const load = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    try {
      const data = await apiFetch<Loop[]>("/loop/feed");
      setLoops(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't load loops."));
    } finally {
      loading.current = false;
      setLoaded(true);
    }
  }, []);

  // Home prepares this screen before it's opened, when it has no focus yet.
  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { loops, error, loaded, reload: load };
}
