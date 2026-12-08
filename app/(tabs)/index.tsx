import { useState } from "react";
import { FlatList, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import PostCard from "@/components/PostCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { StoriesTray } from "@/components/StoriesTray";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { usePublishedPosts } from "@/hooks/usePublishedPosts";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function HomeScreen() {
  const { posts: publishedPosts, error, reload } = usePublishedPosts();
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const tintColor = useThemeColor({}, "tint");
  const dangerColor = useThemeColor({}, "danger");

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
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
          ListHeaderComponent={<StoriesTray />}
          ListEmptyComponent={
            <ThemedText
              type="muted"
              style={[styles.empty, error ? { color: dangerColor } : undefined]}
            >
              {error ?? "No posts yet. Be the first to share something."}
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
