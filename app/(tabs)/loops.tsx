import { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, type ListViewToken } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import LoopCard from "@/components/LoopCard";
import { LoopSkeleton } from "@/components/Skeleton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useLoopsFeed } from "@/hooks/useLoopsFeed";
import { useThemeColor } from "@/hooks/useThemeColor";
import type { Loop } from "@/types/loop";

const Loops = () => {
  const router = useRouter();
  const { loops, error, loaded } = useLoopsFeed();
  const [itemHeight, setItemHeight] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const iconColor = useThemeColor({}, "icon");
  const list = useRef<FlatList<Loop>>(null);
  // Tracks whether the initial-mount default below has already run, so it
  // fires once per feed load rather than re-firing (and fighting a
  // legitimate "nothing visible mid-swipe" null) every time activeId
  // happens to become null again later.
  const hasDefaultedActiveId = useRef(false);

  // Only one loop should ever play at a time -- FlatList keeps a few
  // neighboring items mounted for smooth scrolling, so without a
  // viewability check every mounted video would start playing at once.
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const visible = viewableItems.find((v) => v.isViewable);
    setActiveId(visible ? (visible.item as Loop).id : null);
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;

  // onViewableItemsChanged only fires on a scroll event on some RN versions
  // -- it does not run for the item that's already visible on initial mount.
  // Without this, the first (or only) loop would never become active until
  // the user scrolls, leaving it stuck showing its thumbnail forever instead
  // of ever mounting a real player.
  useEffect(() => {
    if (!hasDefaultedActiveId.current && loops.length > 0) {
      hasDefaultedActiveId.current = true;
      setActiveId(loops[0].id);
    }
  }, [loops]);

  // A loop that was just posted comes first, so go there from further down.
  const { posted } = useLocalSearchParams<{ posted?: string }>();
  useEffect(() => {
    if (posted) list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [posted]);

  // Black is reserved for the actual video-bearing state below -- the
  // empty/error states are plain app screens and should follow the app's
  // own light/dark theme like every other screen, not look like video player
  // chrome with nothing to show.
  let body: React.ReactNode = null;
  if (error) {
    body = (
      <ThemedView style={styles.empty}>
        <ThemedText type="muted" style={styles.emptyText}>
          {error}
        </ThemedText>
      </ThemedView>
    );
  } else if (!loaded) {
    body = <LoopSkeleton />;
  } else if (loops.length === 0) {
    body = (
      <ThemedView style={styles.empty}>
        <Ionicons name="film-outline" size={32} color={iconColor} />
        <ThemedText type="muted" style={styles.emptyText}>
          No loops yet. Be the first to post one.
        </ThemedText>
      </ThemedView>
    );
  } else if (itemHeight > 0) {
    body = (
      <FlatList
        ref={list}
        style={styles.videoContainer}
        data={loops}
        keyExtractor={(loop) => loop.id}
        renderItem={({ item }) => (
          <LoopCard data={item} isCurrent={item.id === activeId} height={itemHeight} />
        )}
        // Two loops either side of the current one: each mounted loop loads
        // its video, so more would compete with the one being watched.
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={5}
        getItemLayout={(_, index) => ({ length: itemHeight, offset: itemHeight * index, index })}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={itemHeight}
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
      />
    );
  }

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex} onLayout={(e) => setItemHeight(e.nativeEvent.layout.height)}>
        {body}

        <Pressable
          onPress={() => router.push("/loops/new")}
          style={styles.newButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="New loop"
        >
          <Ionicons name="add" size={26} color="#fff" />
        </Pressable>
      </ThemedView>
    </SafeAreaView>
  );
};

export default Loops;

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
