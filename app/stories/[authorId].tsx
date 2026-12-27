import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEvent, useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";

import { StoryAdSlide } from "@/components/ads/AdViews";
import { Avatar } from "@/components/Avatar";
import { ModerationMenuButton } from "@/components/ModerationMenu";
import { ThemedText } from "@/components/ThemedText";
import { VerificationBadge } from "@/components/VerificationBadge";
import { useAuth } from "@/contexts/AuthContext";
import { orderedStoryGroups, useStories } from "@/hooks/useStories";
import { useGoBack } from "@/hooks/useGoBack";
import { storyAdDurationMs, useInterleavedAds, type AdRow } from "@/lib/ads";
import { apiFetch } from "@/lib/api";
import type { StoryGroup } from "@/types/story";
import { formatRelativeTime } from "@/utils/formatRelativeTime";

// How long an IMAGE story stays up before auto-advancing -- a VIDEO story
// instead advances on its own `playToEnd` event, matching its real length.
const IMAGE_DURATION_MS = 5000;

// A stop in the viewer: one person's stories, or a sponsored story between
// two people. Identified by key rather than by index, because a sponsored
// story loading in ahead of the current one shifts every index after it.
type Entry = AdRow<StoryGroup>;
type Position = { key: string; storyIndex: number };

function entryKey(entry: Entry): string {
  return entry.type === "ad" ? `ad:${entry.slot}` : `group:${entry.item.Author.id}`;
}

const StoryViewer = () => {
  const { authorId } = useLocalSearchParams<{ authorId: string }>();
  const router = useRouter();
  const goBack = useGoBack();
  const { user } = useAuth();
  const { groups } = useStories();

  const ordered = useMemo(() => (user ? orderedStoryGroups(groups, user.id) : []), [groups, user]);
  const sequence = useInterleavedAds("stories", ordered);
  // null until the feed's first load resolves and we've located the
  // requested author in it -- doubles as the "not yet initialized" sentinel,
  // so there's no separate ref to keep in sync with this state.
  const [position, setPosition] = useState<Position | null>(null);
  // While the report/block sheet is open, so the story can't advance (or a
  // video keep playing) underneath it.
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (position !== null || ordered.length === 0) return;
    const idx = ordered.findIndex((g) => g.Author.id === authorId);
    if (idx < 0) {
      // The requested author has no active stories (e.g. everything expired
      // between the tray's render and this navigation) -- close rather than
      // silently falling back to whichever group sorts first.
      goBack();
      return;
    }
    setPosition({ key: `group:${authorId}`, storyIndex: 0 });
  }, [ordered, authorId, position, router]);

  const entryIndex = position ? sequence.findIndex((e) => entryKey(e) === position.key) : -1;
  const entry = entryIndex >= 0 ? sequence[entryIndex] : undefined;
  const group = entry?.type === "item" ? entry.item : undefined;
  const ad = entry?.type === "ad" ? entry.ad : undefined;
  const storyIndex = position?.storyIndex ?? 0;
  const story = group?.stories[storyIndex];

  // What we were showing is gone (the person's stories expired, or a
  // sponsored story was withdrawn): close rather than jump somewhere else.
  useEffect(() => {
    if (position !== null && entryIndex < 0) goBack();
  }, [position, entryIndex, goBack]);

  const player = useVideoPlayer(
    story?.mediaType === "VIDEO" ? { uri: story.mediaUrl, useCaching: true } : null,
    (p) => {
      p.loop = false;
    },
  );
  // Fetch this person's next photo while the current story is up.
  const nextStory = group?.stories[storyIndex + 1];
  useEffect(() => {
    if (nextStory?.mediaType === "IMAGE") Image.prefetch(nextStory.mediaUrl).catch(() => {});
  }, [nextStory?.mediaType, nextStory?.mediaUrl]);
  const { status } = useEvent(player, "statusChange", { status: player.status });
  // Swapping the player's source (e.g. advancing to a different video story)
  // goes through expo-video's async replaceAsync(), so play() has to wait
  // until the new source is actually ready -- calling it in the same tick as
  // the swap races it and the play() call gets silently dropped (see
  // LoopCard.tsx's comment on the same race).
  useEffect(() => {
    if (story?.mediaType !== "VIDEO" || status !== "readyToPlay") return;
    if (paused) player.pause();
    else player.play();
  }, [story?.id, status, player, paused]);

  // Tap past the last story of the last author, or before the first story of
  // the first author, closes the viewer -- same "edge of the tray" semantics
  // Instagram uses, no wraparound.
  const advance = (direction: 1 | -1) => {
    if (!entry || !position) return;
    const nextStoryIndex = storyIndex + direction;
    if (group && nextStoryIndex >= 0 && nextStoryIndex < group.stories.length) {
      setPosition({ key: position.key, storyIndex: nextStoryIndex });
      return;
    }
    const next = sequence[entryIndex + direction];
    if (next) {
      const lastStory = next.type === "item" ? next.item.stories.length - 1 : 0;
      setPosition({ key: entryKey(next), storyIndex: direction === 1 ? 0 : lastStory });
      return;
    }
    goBack();
  };

  useEventListener(player, "playToEnd", () => advance(1));

  useEffect(() => {
    if (!story || story.viewedByMe) return;
    apiFetch(`/story/${story.id}/view`, { method: "POST" }).catch(() => {});
  }, [story?.id, story?.viewedByMe]);

  useEffect(() => {
    if (!story || story.mediaType !== "IMAGE" || paused) return;
    const timer = setTimeout(() => advance(1), IMAGE_DURATION_MS);
    return () => clearTimeout(timer);
    // advance() closes over state that's already current for this render;
    // re-running this effect on every state change would reset the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id, paused]);

  // Sponsored stories advance on the same kind of timer.
  useEffect(() => {
    if (!ad) return;
    const timer = setTimeout(() => advance(1), storyAdDurationMs(ad));
    return () => clearTimeout(timer);
    // Same reasoning as the timer above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ad]);

  if (ad) {
    return <StoryAdSlide ad={ad} onPrevious={() => advance(-1)} onNext={() => advance(1)} onClose={goBack} />;
  }
  if (!group || !story) return null;
  const isOwnStory = group.Author.id === user?.id;

  return (
    <View style={styles.flex}>
      {story.mediaType === "VIDEO" ? (
        <VideoView
          player={player}
          style={[StyleSheet.absoluteFill, styles.media]}
          contentFit="contain"
          nativeControls={false}
        />
      ) : (
        <Image source={{ uri: story.mediaUrl }} style={[StyleSheet.absoluteFill, styles.media]} resizeMode="contain" />
      )}

      {story.mediaType === "VIDEO" && status === "loading" ? (
        <View style={[StyleSheet.absoluteFill, styles.loadingOverlay]} pointerEvents="none">
          <ActivityIndicator color="#fff" size="large" />
        </View>
      ) : null}

      <Pressable style={styles.leftZone} onPress={() => advance(-1)} hitSlop={0} />
      <Pressable style={styles.rightZone} onPress={() => advance(1)} hitSlop={0} />

      <SafeAreaView style={styles.overlayChrome} edges={["top"]} pointerEvents="box-none">
        <View style={styles.progressRow} pointerEvents="none">
          {group.stories.map((s, i) => (
            <View key={s.id} style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: i <= storyIndex ? "100%" : "0%" }]} />
            </View>
          ))}
        </View>

        <View style={styles.header} pointerEvents="box-none">
          <Avatar size={28} uri={group.Author.avatarUrl} />
          <ThemedText style={styles.authorName} numberOfLines={1}>
            @{group.Author.username ?? "unknown"}
          </ThemedText>
          <VerificationBadge tier={group.Author.verificationTier} />
          <ThemedText type="muted" style={styles.timestamp}>
            {formatRelativeTime(story.createdAt)}
          </ThemedText>
          {!isOwnStory ? (
            <ModerationMenuButton
              target={{ type: "STORY", id: story.id, owner: { id: group.Author.id, username: group.Author.username } }}
              color="#fff"
              size={24}
              onOpenChange={setPaused}
              onBlocked={goBack}
            />
          ) : null}
          <Pressable onPress={goBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
};

export default StoryViewer;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: "#000",
  },
  media: {
    width: "100%",
    height: "100%",
  },
  loadingOverlay: {
    alignItems: "center",
    justifyContent: "center",
  },
  leftZone: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: "30%",
  },
  rightZone: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: "70%",
  },
  overlayChrome: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  progressRow: {
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  progressTrack: {
    flex: 1,
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: "rgba(255,255,255,0.35)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  authorName: {
    color: "#fff",
    fontWeight: "600",
    flexShrink: 1,
  },
  timestamp: {
    flexShrink: 0,
    marginRight: "auto",
    color: "rgba(255,255,255,0.7)",
  },
});
