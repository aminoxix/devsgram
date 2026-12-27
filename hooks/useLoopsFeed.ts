import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, useNavigation } from "expo-router";

import { apiFetch, getErrorMessage } from "@/lib/api";
import type { Loop } from "@/types/loop";

export function useLoopsFeed() {
  const [loops, setLoops] = useState<Loop[]>([]);
  const [error, setError] = useState<string | null>(null);
  // False until the first load settles, so "nothing here" isn't shown early.
  const [loaded, setLoaded] = useState(false);

  // Guards against an older request's response landing after a newer one.
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    try {
      const data = await apiFetch<Loop[]>("/loop/feed");
      if (requestIdRef.current !== requestId) return;
      setLoops(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      if (requestIdRef.current !== requestId) return;
      setError(getErrorMessage(e, "Couldn't load loops."));
    }
    setLoaded(true);
  }, []);

  // Home prepares this screen before it's opened, when it has no focus yet.
  const navigation = useNavigation();
  useEffect(() => {
    if (!navigation.isFocused()) load();
  }, [load, navigation]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { loops, error, loaded, reload: load };
}
