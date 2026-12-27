import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

import { apiFetch, getErrorMessage } from "@/lib/api";
import type { StoryGroup } from "@/types/story";

// Shared by the Home tray and the full-screen viewer -- same fetch shape as
// usePublishedCommits, see that hook for why this is factored out rather than
// hand-rolled per screen. The viewer re-fetches rather than receiving the
// tray's list via navigation params, matching how CommunityScreen re-fetches
// by id instead of being passed its parent's already-loaded data.
export function useStories(followingOnly = false) {
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<StoryGroup[]>(
        followingOnly ? "/story/feed?followingOnly=true" : "/story/feed",
      );
      setGroups(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't load stories."));
    }
  }, [followingOnly]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { groups, error, reload: load };
}

// Shared by the tray and the viewer so swiping through the viewer always
// matches the order the tray showed -- the current user's own stack always
// leads (so it's reachable even with zero other active stories), then
// everyone else's, unseen stacks first so there's always something to tap.
export function orderedStoryGroups(groups: StoryGroup[], currentUserId: string): StoryGroup[] {
  const mine = groups.find((g) => g.Author.id === currentUserId);
  const others = groups
    .filter((g) => g.Author.id !== currentUserId)
    .sort((a, b) => Number(a.viewedByMe) - Number(b.viewedByMe));
  return mine ? [mine, ...others] : others;
}
