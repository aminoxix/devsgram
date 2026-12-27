import { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, type ListViewToken } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import ReelCard from "@/components/ReelCard";
import { ReelSkeleton } from "@/components/Skeleton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useReelsFeed } from "@/hooks/useReelsFeed";
import { useThemeColor } from "@/hooks/useThemeColor";
import type { Reel } from "@/types/reel";

const Reels = () => {
  const router = useRouter();
  const { reels, error, loaded } = useReelsFeed();
  const [itemHeight, setItemHeight] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const iconColor = useThemeColor({}, "icon");
  // Tracks whether the initial-mount default below has already run, so it
  // fires once per feed load rather than re-firing (and fighting a
  // legitimate "nothing visible mid-swipe" null) every time activeId
  // happens to become null again later.
  const hasDefaultedActiveId = useRef(false);

  // Only one reel should ever play at a time -- FlatList keeps a few
  // neighboring items mounted for smooth scrolling, so without a
  // viewability check every mounted video would start playing at once.
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const visible = viewableItems.find((v) => v.isViewable);
    setActiveId(visible ? (visible.item as Reel).id : null);
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;

  // onViewableItemsChanged only fires on a scroll event on some RN versions
  // -- it does not run for the item that's already visible on initial mount.
  // Without this, the first (or only) reel would never become active until
  // the user scrolls, leaving it stuck showing its thumbnail forever instead
  // of ever mounting a real player.
  useEffect(() => {
    if (!hasDefaultedActiveId.current && reels.length > 0) {
      hasDefaultedActiveId.current = true;
      setActiveId(reels[0].id);
    }
  }, [reels]);

  // Black is reserved for the actual video-bearing state below -- the
  // empty/error states are plain app screens and should follow the app's
  // own light/dark theme like every other screen, not look like video player
  // chrome with nothing to show.
  const renderBody = () => {
    if (error) {
      return (
        <ThemedView style={styles.empty}>
          <ThemedText type="muted" style={styles.emptyText}>
            {error}
          </ThemedText>
        </ThemedView>
      );
    }
    if (!loaded) {
      return <ReelSkeleton />;
    }
    if (reels.length === 0) {
      return (
        <ThemedView style={styles.empty}>
          <Ionicons name="film-outline" size={32} color={iconColor} />
          <ThemedText type="muted" style={styles.emptyText}>
            No reels yet. Be the first to post one.
          </ThemedText>
        </ThemedView>
      );
    }
    if (itemHeight === 0) {
      return null;
    }
    return (
      <FlatList
        style={styles.videoContainer}
        data={reels}
        keyExtractor={(reel) => reel.id}
        renderItem={({ item }) => (
          <ReelCard data={item} isActive={item.id === activeId} height={itemHeight} />
        )}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={itemHeight}
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
      />
    );
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex} onLayout={(e) => setItemHeight(e.nativeEvent.layout.height)}>
        {renderBody()}

        <Pressable
          onPress={() => router.push("/reels/new")}
          style={styles.newButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="New reel"
        >
          <Ionicons name="add" size={26} color="#fff" />
        </Pressable>
      </ThemedView>
    </SafeAreaView>
  );
};

export default Reels;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  videoContainer: {
    flex: 1,
    backgroundColor: "#000",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 40,
  },
  emptyText: {
    textAlign: "center",
  },
  newButton: {
    position: "absolute",
    top: 16,
    left: 16,
    backgroundColor: "rgba(0,0,0,0.45)",
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
});
