import { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { FeedAdCard } from "@/components/ads/AdViews";
import { BackHeader } from "@/components/BackHeader";
import CommitCard from "@/components/CommitCard";
import { CommitListSkeleton } from "@/components/Skeleton";
import { ThemedText } from "@/components/ThemedText";
import { Layout } from "@/constants/Layout";
import { useThemeColor } from "@/hooks/useThemeColor";
import { adRowKey, useInterleavedAds } from "@/lib/ads";
import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import type { Commit } from "@/types/commit";

// Standalone single-commit view -- reached by tapping a commit tile in the
// Discover grid (ExploreTile). Reuses CommitCard as-is so this screen gets the
// same like/explain/tags treatment as every other commit listing for free.
// Below the commit, "More like this" keeps the scroll going: commits sharing its
// tags first, then the newest of the rest (ranked by the backend).
export default function CommitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const dangerColor = useThemeColor({}, "danger");

  const [commit, setCommit] = useState<Commit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [related, setRelated] = useState<Commit[]>([]);
  const relatedRows = useInterleavedAds("feed", related);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = await apiFetch<Commit>(`/commit/${id}`);
      setCommit(data);
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setError("Commit not found.");
      } else {
        setError(getErrorMessage(e, "Couldn't load this commit."));
      }
    } finally {
      setLoaded(true);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Once per commit rather than on every focus, so coming back from a profile
  // doesn't reshuffle the list under the reader. A failure just leaves the
  // list empty: the commit itself is what was asked for.
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setRelated([]);
    apiFetch<Commit[]>(`/commit/${id}/related`)
      .then((data) => {
        if (!cancelled) setRelated(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id]);

  const removeRelated = useCallback((commitId: string) => {
    setRelated((current) => current.filter((p) => p.id !== commitId));
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <BackHeader title="Commit" bordered={false} />

      {!loaded ? (
        <CommitListSkeleton />
      ) : error ? (
        <ThemedText type="muted" style={[styles.empty, { color: dangerColor }]}>
          {error}
        </ThemedText>
      ) : commit ? (
        <FlatList
          data={relatedRows}
          keyExtractor={(row) => (row.type === "ad" ? adRowKey("feed", row.slot) : row.item.id)}
          renderItem={({ item: row }) =>
            row.type === "ad" ? <FeedAdCard ad={row.ad} /> : <CommitCard data={row.item} onDeleted={removeRelated} />
          }
          contentContainerStyle={[styles.listContent, Layout.readableColumn]}
          ListHeaderComponent={
            <>
              <CommitCard data={commit} onDeleted={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
              {related.length > 0 ? (
                <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>
                  More like this
                </ThemedText>
              ) : null}
            </>
          }
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 24,
  },
  sectionTitle: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 12,
  },
  empty: {
    textAlign: "center",
    marginTop: 40,
  },
});
