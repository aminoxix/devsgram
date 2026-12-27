import { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet } from "react-native";
import { Directions, Gesture, GestureDetector } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { FeedAdCard } from "@/components/ads/AdViews";
import CommitCard from "@/components/CommitCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { CommitListSkeleton } from "@/components/Skeleton";
import { StoriesTray } from "@/components/StoriesTray";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { usePublishedCommits } from "@/hooks/usePublishedCommits";
import { useThemeColor } from "@/hooks/useThemeColor";
import { Layout } from "@/constants/Layout";
import { adRowKey, useInterleavedAds } from "@/lib/ads";

export default function HomeScreen() {
  const { commits: publishedCommits, error, loaded, reload } = usePublishedCommits();
  const feedRows = useInterleavedAds("feed", publishedCommits);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const tintColor = useThemeColor({}, "tint");
  const dangerColor = useThemeColor({}, "danger");

  // Once Home is up, get the first loops ready in the background so the Loops
  // tab opens on a picture instead of a wait.
  useEffect(() => {
    if (loaded) router.prefetch("/loops");
  }, [loaded, router]);

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  // Additive discoverability shortcuts, not a replacement for the header
  // buttons -- swipe right reveals story capture (as if it sits to the
  // left), swipe left reveals communities (as if it sits to the right),
  // same destinations the header's own tap targets already reach.
  // .runOnJS(true): onEnd runs as a UI-thread worklet by default, and
  // router.push is a plain JS-thread function -- calling it directly throws
  // "[Worklets] Tried to synchronously call a Remote Function".
  const flingToStories = Gesture.Fling()
    .direction(Directions.RIGHT)
    .runOnJS(true)
    .onEnd(() => router.push("/stories/new"));
  const flingToCommunities = Gesture.Fling()
    .direction(Directions.LEFT)
    .runOnJS(true)
    .onEnd(() => router.push("/communities"));
  const homeFling = Gesture.Race(flingToStories, flingToCommunities);

  return (
    <GestureDetector gesture={homeFling}>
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
            data={feedRows}
            keyExtractor={(row) => (row.type === "ad" ? adRowKey("feed", row.slot) : row.item.id)}
            renderItem={({ item: row }) =>
              row.type === "ad" ? <FeedAdCard ad={row.ad} /> : <CommitCard data={row.item} />
            }
            contentContainerStyle={[styles.listContent, Layout.readableColumn]}
            refreshing={refreshing}
            onRefresh={onRefresh}
            ListHeaderComponent={<StoriesTray />}
            ListEmptyComponent={
              loaded ? (
                <ThemedText
                  type="muted"
                  style={[styles.empty, error ? { color: dangerColor } : undefined]}
                >
                  {error ?? "No commits yet. Be the first to share something."}
                </ThemedText>
              ) : (
                <CommitListSkeleton />
              )
            }
          />
        </ThemedView>
      </SafeAreaView>
    </GestureDetector>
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
