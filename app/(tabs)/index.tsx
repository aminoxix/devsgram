import { useEffect, useState } from "react";
import { FlatList, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import PostCard from "@/components/PostCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import type { Post } from "@/types/post";

export default function HomeScreen() {
  const [publishedPosts, setPublishedPosts] = useState<Post[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(
          `${process.env.EXPO_PUBLIC_BACKEND_ENDPOINT}/post/published`
        );
        const data = await response.json();
        setPublishedPosts(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
      }
    };

    fetchData();
  }, []);

  // /post/drafts now requires a logged-in user's token (added in P0's auth
  // work); there's no auth session yet in the app (Phase 2), so skip the
  // call rather than fire a request that's guaranteed to 401.

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader title="devsgram" subtitle="What are you building today?" />
        <FlatList
          data={publishedPosts}
          keyExtractor={(post) => post.id}
          renderItem={({ item }) => <PostCard data={item} />}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <ThemedText type="muted" style={styles.empty}>
              No posts yet. Be the first to share something.
            </ThemedText>
          }
        />
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  listContent: {
    paddingTop: 16,
    paddingBottom: 24,
  },
  empty: {
    textAlign: "center",
    marginTop: 40,
  },
});
