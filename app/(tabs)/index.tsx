import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import PostCard from "@/components/PostCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch } from "@/lib/api";
import type { Post } from "@/types/post";

export default function HomeScreen() {
  const [publishedPosts, setPublishedPosts] = useState<Post[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const tintColor = useThemeColor({}, "tint");

  const loadFeed = useCallback(async () => {
    try {
      const data = await apiFetch<Post[]>("/post/published");
      setPublishedPosts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadFeed();
    }, [loadFeed]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFeed();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader
          title="devsgram"
          subtitle="What are you building today?"
          right={
            <Pressable
              onPress={() => router.push("/communities")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Communities"
            >
              <Ionicons name="people-outline" size={22} color={tintColor} />
            </Pressable>
          }
        />
        <FlatList
          data={publishedPosts}
          keyExtractor={(post) => post.id}
          renderItem={({ item }) => <PostCard data={item} />}
          contentContainerStyle={styles.listContent}
          refreshing={refreshing}
          onRefresh={onRefresh}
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
