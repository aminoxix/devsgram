import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { BackHeader } from "@/components/BackHeader";
import PostCard from "@/components/PostCard";
import { ThemedText } from "@/components/ThemedText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import type { Post } from "@/types/post";

// Standalone single-post view -- reached by tapping a post tile in the
// Discover grid (ExploreTile), which used to route straight to the
// author's profile instead. Reuses PostCard as-is so this screen gets the
// same like/explain/tags treatment as every other post listing for free.
export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const dangerColor = useThemeColor({}, "danger");

  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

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

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <BackHeader title="Post" bordered={false} />

      {!loaded ? (
        <ActivityIndicator style={styles.empty} />
      ) : error ? (
        <ThemedText type="muted" style={[styles.empty, { color: dangerColor }]}>
          {error}
        </ThemedText>
      ) : post ? (
        <View style={styles.column}>
          <PostCard data={post} onDeleted={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  column: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
  },
  empty: {
    textAlign: "center",
    marginTop: 40,
  },
});
