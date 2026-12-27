import { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { FeedAdCard } from "@/components/ads/AdViews";
import { BackHeader } from "@/components/BackHeader";
import PostCard from "@/components/PostCard";
import { PostListSkeleton } from "@/components/Skeleton";
import { ThemedText } from "@/components/ThemedText";
import { Layout } from "@/constants/Layout";
import { useThemeColor } from "@/hooks/useThemeColor";
import { adRowKey, useInterleavedAds } from "@/lib/ads";
import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import type { Post } from "@/types/post";

// Standalone single-post view -- reached by tapping a post tile in the
// Discover grid (ExploreTile). Reuses PostCard as-is so this screen gets the
// same like/explain/tags treatment as every other post listing for free.
// Below the post, "More like this" keeps the scroll going: posts sharing its
// tags first, then the newest of the rest (ranked by the backend).
export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const dangerColor = useThemeColor({}, "danger");

  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [related, setRelated] = useState<Post[]>([]);
  const relatedRows = useInterleavedAds("feed", related);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = await apiFetch<Post>(`/post/${id}`);
      setPost(data);
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setError("Post not found.");
      } else {
        setError(getErrorMessage(e, "Couldn't load this post."));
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

  // Once per post rather than on every focus, so coming back from a profile
  // doesn't reshuffle the list under the reader. A failure just leaves the
  // list empty: the post itself is what was asked for.
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setRelated([]);
    apiFetch<Post[]>(`/post/${id}/related`)
      .then((data) => {
        if (!cancelled) setRelated(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id]);

  const removeRelated = useCallback((postId: string) => {
    setRelated((current) => current.filter((p) => p.id !== postId));
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <BackHeader title="Post" bordered={false} />

      {!loaded ? (
        <PostListSkeleton />
      ) : error ? (
        <ThemedText type="muted" style={[styles.empty, { color: dangerColor }]}>
          {error}
        </ThemedText>
      ) : post ? (
        <FlatList
          data={relatedRows}
          keyExtractor={(row) => (row.type === "ad" ? adRowKey("feed", row.slot) : row.item.id)}
          renderItem={({ item: row }) =>
            row.type === "ad" ? <FeedAdCard ad={row.ad} /> : <PostCard data={row.item} onDeleted={removeRelated} />
          }
          contentContainerStyle={[styles.listContent, Layout.readableColumn]}
          ListHeaderComponent={
            <>
              <PostCard data={post} onDeleted={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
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
