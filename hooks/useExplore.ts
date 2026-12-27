import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

import { apiFetch, getErrorMessage } from "@/lib/api";
import type { ExploreItem } from "@/types/explore";

// Backs the Search tab's grid (no query entered) -- same fetch shape as
// usePublishedCommits/useStories, see those for why this is factored out.
export function useExplore() {
  const [items, setItems] = useState<ExploreItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  // False until the first load settles, so "nothing here" isn't shown early.
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<ExploreItem[]>("/search/explore");
      setItems(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't load the explore grid."));
    } finally {
      setLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { items, error, loaded, reload: load };
}
