import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

import { apiFetch, getErrorMessage } from "@/lib/api";
import type { ExploreItem } from "@/types/explore";

// Backs the Search tab's grid (no query entered) -- same fetch shape as
// usePublishedPosts/useStories, see those for why this is factored out.
export function useExplore() {
  const [items, setItems] = useState<ExploreItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<ExploreItem[]>("/search/explore");
      setItems(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't load the explore grid."));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { items, error, reload: load };
}
