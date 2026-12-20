import { memo, useMemo } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "./Avatar";
import { ThemedText } from "./ThemedText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuth } from "@/contexts/AuthContext";
import { orderedStoryGroups, useStories } from "@/hooks/useStories";
import type { StoryGroup } from "@/types/story";
import { usePreloadAds } from "@/lib/ads";

const RING_SIZE = 56;

// Instagram's tray: your own ring always leads, followed by everyone else's
// active stories (unseen first so there's something to actually tap). No
// following-gate here either -- same "global, no following-filter" scope
// call StoryService.feed() makes, matching the Home feed and Reels.
export const StoriesTray = memo(function StoriesTray() {
  const { user } = useAuth();
  const { groups } = useStories();
  const router = useRouter();
  const accentColor = useThemeColor({}, "tint");
  const borderColor = useThemeColor({}, "border");
  const onAccentColor = useThemeColor({}, "onAccent");

  // Shared with the viewer so the tray's visual order and the viewer's swipe
  // order can never drift apart (see hooks/useStories.ts).
  const ordered = useMemo(() => (user ? orderedStoryGroups(groups, user.id) : []), [groups, user]);
  // Story ads are fetched while the tray is on screen, so one is ready by
  // the time someone opens a story and reaches the ad's slot.
  usePreloadAds("stories", ordered.length);

  if (!user) return null;

  const myGroup = ordered.find((g) => g.Author.id === user.id);
  const otherGroups = ordered.filter((g) => g.Author.id !== user.id);

  const openGroup = (authorId: string) =>
    router.push({ pathname: "/stories/[authorId]", params: { authorId } });

  const renderItem = ({ item }: { item: StoryGroup }) => (
    <Pressable onPress={() => openGroup(item.Author.id)} style={styles.item} hitSlop={4}>
      <View style={[styles.ring, { borderColor: item.viewedByMe ? borderColor : accentColor }]}>
        <Avatar size={RING_SIZE} uri={item.Author.avatarUrl} />
      </View>
      <ThemedText type="muted" style={styles.label} numberOfLines={1}>
        @{item.Author.username ?? "unknown"}
      </ThemedText>
    </Pressable>
  );

  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.tray}
      contentContainerStyle={styles.trayContent}
      data={otherGroups}
      keyExtractor={(g) => g.Author.id}
      renderItem={renderItem}
      ListHeaderComponent={
        <Pressable
          onPress={() => (myGroup ? openGroup(user.id) : router.push("/stories/new"))}
          style={styles.item}
          hitSlop={4}
        >
          {/* Always neutral, unlike everyone else's ring below -- a
              self-authored story never gets a StoryView row (see
              StoryService.markViewed()), so viewedByMe on your own group is
              always false and would otherwise show as permanently "unseen". */}
          <View style={[styles.ring, { borderColor }]}>
            <Avatar size={RING_SIZE} uri={user.avatarUrl} />
            {/* Always visible (not gated on !myGroup) so you can add another
                story the same day without first opening the viewer -- its
                own Pressable, layered on top, so it always opens the
                camera/library picker even when the ring itself opens the
                viewer. */}
            <Pressable
              onPress={() => router.push("/stories/new")}
              style={[styles.addBadge, { backgroundColor: accentColor }]}
              hitSlop={8}
            >
              <Ionicons name="add" size={12} color={onAccentColor} />
            </Pressable>
          </View>
          <ThemedText type="muted" style={styles.label} numberOfLines={1}>
            Your story
          </ThemedText>
        </Pressable>
      }
    />
  );
});

const styles = StyleSheet.create({
  tray: {
    flexGrow: 0,
  },
  trayContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 14,
  },
  item: {
    width: RING_SIZE + 12,
    alignItems: "center",
    gap: 4,
  },
  ring: {
    width: RING_SIZE + 6,
    height: RING_SIZE + 6,
    borderRadius: (RING_SIZE + 6) / 2,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  addBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 11,
    width: RING_SIZE + 12,
    textAlign: "center",
  },
});
