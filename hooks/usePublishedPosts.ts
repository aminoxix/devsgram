import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

import { apiFetch, getErrorMessage } from "@/lib/api";
import type { Post } from "@/types/post";

// Shared by any screen that shows the public feed (Home, Search's Discover
// default) -- one fetch shape and error-handling convention, so a future
// change (pagination, personalization) doesn't have to be re-applied to
// hand-rolled copies that would otherwise drift apart.
export function usePublishedPosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [error, setError] = useState<string | null>(null);
  // False until the first load settles, so "nothing here" isn't shown early.
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Post[]>("/post/published");
      setPosts(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't load posts."));
    } finally {
      setLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { posts, error, loaded, reload: load };
}
